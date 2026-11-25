import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, booleanAttribute } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidatorFn, ValidationErrors, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Observable, Subject } from 'rxjs';
import { takeUntil, skip } from 'rxjs/operators';
import { PatientsService } from '@services/patients.service';
import { Patient } from '@interfaces/patients';
import { NotificationService } from '@shared/services/notification.service';
import { getHttpErrorCode } from '@shared/utils/http-error.util';
import { getUserFacingErrorMessage } from '@shared/utils/error-presentation.util';
import { FormFieldComponent } from '@shared/components/form-field/form-field.component';
import { UiToggleComponent, ToggleOption } from '@shared/ui/toggle.component';
import { UiBadgeChipComponent } from '@shared/ui/badge-chip.component';
import { PatientPayload, toPatientPayload } from '@models/dto/patients.dto';
import { ConfirmDialogComponent } from '@documents/components/confirm-dialog/confirm-dialog.component';
import { cuilValidator } from '@utils/custome-validators/cuil.validator';

function validDateValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
        if (!control.value) {
            return null;
        }

        const date = new Date(control.value);
        if (!(date instanceof Date) || isNaN(date.getTime())) {
            return { invalidDate: { value: control.value } };
        }

        const today = new Date();
        today.setHours(23, 59, 59, 999);
        if (date > today) {
            return { futureDate: { value: control.value } };
        }

        const minDate = new Date('1900-01-01');
        if (date < minDate) {
            return { tooOldDate: { value: control.value } };
        }

        return null;
    };
}

@Component({
    selector: 'app-edit-patient',
    templateUrl: './edit-patient.component.html',
    styleUrls: ['./edit-patient.component.sass'],
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        MatButtonModule,
        MatIconModule,
        MatCardModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        FormFieldComponent,
        UiToggleComponent,
        UiBadgeChipComponent
    ]
})
export class EditPatientComponent implements OnInit, OnDestroy {
    @Input() patient?: Patient;
    @Input() mode: 'edit' | 'create' = 'edit';
    @Input() prefillDni?: string;
    @Input({ transform: booleanAttribute }) showFechaNac = true;
    @Input({ transform: booleanAttribute }) showActions = true;
    @Input({ transform: booleanAttribute }) showHeader = true;
    @Input({ transform: booleanAttribute }) inlineErrors = false;
    @Input() subtitle = '';
    @Output() saved = new EventEmitter<Patient>();
    @Output() cancelled = new EventEmitter<void>();
    @Output() savingChange = new EventEmitter<boolean>();
    @Output() saveErrorChange = new EventEmitter<string | null>();

    editForm: FormGroup;
    sexOptions: string[] = ['Femenino', 'Masculino', 'Otro'];
    isSubmit = false;
    saveError: string | null = null;
    submitted = false;
    validationStatus: 'validado' | 'temporal' | '' = '';
    isValidating = false;
    validatedInSession = false;
    dniMode: 'con-dni' | 'sin-dni' = 'con-dni';
    readonly dniModeOptions: ToggleOption[] = [
        { value: 'con-dni', label: 'Con DNI', icon: 'badge' },
        { value: 'sin-dni', label: 'Sin DNI', icon: 'person_off' },
    ];
    nameMode: 'real' | 'autopercibido' = 'real';
    readonly nameModeOptions: ToggleOption[] = [
        { value: 'real', label: 'Nombre real', icon: 'person' },
        { value: 'autopercibido', label: 'Autopercibido', icon: 'record_voice_over' },
    ];
    private destroy$ = new Subject<void>();

    constructor(
        private fb: FormBuilder,
        private patientsService: PatientsService,
        private notification: NotificationService,
        private dialog: MatDialog
    ) {
        this.editForm = this.fb.group({
            dni: ['', [Validators.minLength(6), Validators.maxLength(8), Validators.pattern('^[0-9]*$')]],
            lastName: ['', Validators.required],
            firstName: ['', Validators.required],
            nombreAutopercibido: [''],
            sex: ['', Validators.required],
            fechaNac: ['', [validDateValidator()]],
            cuil: ['', [cuilValidator]]
        });
        this.applyDniMode('con-dni');
    }

    ngOnInit(): void {
        this.validatedInSession = false;
        if (this.mode === 'edit' && this.patient) {
            this.editForm.patchValue({
                dni: this.patient.dni || '',
                lastName: this.patient.lastName || '',
                firstName: this.patient.firstName || '',
                nombreAutopercibido: this.patient.nombreAutopercibido || '',
                sex: this.patient.sex || '',
                fechaNac: this.patient.fechaNac ? this.toDateInputValue(this.patient.fechaNac) : '',
                cuil: this.patient.cuil || ''
            });
            const estado = this.patient.status || this.patient.estado || '';
            this.validationStatus = estado.toLowerCase() === 'validado' ? 'validado' : estado.toLowerCase() === 'temporal' ? 'temporal' : '';
            this.applyDniMode(this.patient.dni ? 'con-dni' : 'sin-dni');
        } else if (this.mode === 'create' && this.prefillDni) {
            this.editForm.patchValue({ dni: this.prefillDni });
        }

        this.editForm.get('dni')?.valueChanges.pipe(
            skip(1),
            takeUntil(this.destroy$)
        ).subscribe(() => {
            this.validationStatus = '';
            this.validatedInSession = false;
        });

        this.editForm.get('cuil')?.valueChanges.pipe(
            takeUntil(this.destroy$)
        ).subscribe((value) => {
            const digits = (value || '').replace(/\D/g, '').slice(0, 11);
            if (digits !== value) {
                this.editForm.get('cuil')?.setValue(digits, { emitEvent: false });
            }
        });
    }

    get hasRealName(): boolean {
        return !!((this.editForm.get('firstName')?.value || '') as string).trim();
    }

    onNameModeChange(mode: string): void {
        if (mode === 'autopercibido' && !this.hasRealName) {
            return;
        }
        this.nameMode = mode === 'autopercibido' ? 'autopercibido' : 'real';
    }

    get isDniModeLocked(): boolean {
        return this.validationStatus === 'validado';
    }

    onDniModeChange(mode: string): void {
        if (this.isDniModeLocked) { return; }
        this.applyDniMode(mode === 'sin-dni' ? 'sin-dni' : 'con-dni');
    }

    private applyDniMode(mode: 'con-dni' | 'sin-dni'): void {
        this.dniMode = mode;
        const dniControl = this.editForm.get('dni');
        if (!dniControl) { return; }
        if (mode === 'sin-dni') {
            dniControl.setValue('', { emitEvent: false });
            dniControl.clearValidators();
            dniControl.disable({ emitEvent: false });
            if (this.validationStatus !== 'validado') {
                this.validationStatus = 'temporal';
            }
        } else {
            dniControl.enable({ emitEvent: false });
            dniControl.setValidators([Validators.required, Validators.minLength(6), Validators.maxLength(8), Validators.pattern('^[0-9]*$')]);
            if (this.validationStatus === 'validado') {
                dniControl.disable({ emitEvent: false });
            } else {
                this.validationStatus = '';
            }
        }
        dniControl.updateValueAndValidity({ emitEvent: false });
    }

    get sinDni(): boolean {
        return this.dniMode === 'sin-dni';
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    get minDateStr(): string { return '1900-01-01'; }
    get maxDateStr(): string {
        const d = new Date();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${d.getFullYear()}-${mm}-${dd}`;
    }

    get isCreate(): boolean { return this.mode === 'create'; }

    onSubmit(): void {
        this.submitted = true;
        this.setSaveError(null);
        if (!this.editForm.valid) {
            this.editForm.markAllAsTouched();
            return;
        }

        this.setSubmitting(true);

        const formValue = this.editForm.getRawValue();
        const payload = toPatientPayload(formValue);

        if (this.mode === 'create') {
            const dni = formValue.dni || '';
            if (!dni) {
                this.createPatient(payload);
                return;
            }
            this.patientsService.getPatientByDni(dni).subscribe({
                next: (existing) => {
                    if (existing.length > 0 && existing[0]._id) {
                        this.dialog.open(ConfirmDialogComponent, {
                            panelClass: ['confirm-dialog-panel', 'dialog-md'],
                            data: {
                                title: 'Paciente existente',
                                message: `Ya existe un paciente registrado con el DNI ${dni}. ¿Desea reemplazar los datos actuales con los nuevos?`
                            }
                        }).afterClosed().subscribe((result) => {
                            if (result) {
                                this.persistPatient(existing[0]._id, payload).subscribe({
                                    next: (updatedPatient) => {
                                        this.setSubmitting(false);
                                        const estado = updatedPatient.status || updatedPatient.estado || '';
                                        this.validationStatus = estado.toLowerCase() === 'validado' ? 'validado' : estado.toLowerCase() === 'temporal' ? 'temporal' : '';
                                        this.notification.success('Paciente actualizado correctamente');
                                        this.saved.emit(updatedPatient);
                                    },
                                    error: (err) => {
                                        this.setSubmitting(false);
                                        this.notification.error('No fue posible actualizar el paciente');
                                    }
                                });
                            } else {
                                this.setSubmitting(false);
                            }
                        });
                    } else {
                        this.createPatient(payload);
                    }
                },
                error: () => {
                    this.createPatient(payload);
                }
            });
            return;
        }

        if (!this.patient?._id) {
            this.setSubmitting(false);
            const message = 'No se puede editar este paciente porque no tiene identificador.';
            this.setSaveError(message);
            if (!this.inlineErrors) {
                this.notification.error('No se puede editar este paciente');
            }
            return;
        }

        this.persistPatient(this.patient._id, payload).subscribe({
            next: (updatedPatient) => {
                this.setSubmitting(false);
                this.notification.success('Paciente guardado correctamente');
                this.saved.emit(updatedPatient);
            },
            error: (err) => {
                this.setSubmitting(false);
                if (getHttpErrorCode(err) === 'PATIENT_DUPLICATED') {
                    const dniControl = this.editForm.get('dni');
                    if (dniControl) {
                        dniControl.markAsTouched();
                        dniControl.setErrors({ duplicateDni: true });
                    }
                }
                this.setSaveError(getUserFacingErrorMessage(err, 'No fue posible actualizar el paciente'));
                if (!this.inlineErrors) {
                    this.notification.httpError(err);
                }
            }
        });
    }

    private setSubmitting(value: boolean): void {
        this.isSubmit = value;
        this.savingChange.emit(value);
    }

    private setSaveError(message: string | null): void {
        this.saveError = message;
        this.saveErrorChange.emit(message);
    }

    private persistPatient(id: string, payload: PatientPayload): Observable<Patient> {
        return this.validatedInSession
            ? this.patientsService.updateValidatedPatient(id, payload)
            : this.patientsService.updatePatient(id, payload);
    }

    private createPatient(payload: PatientPayload): void {
        this.patientsService.createPatient(payload).subscribe({
            next: (newPatient) => {
                this.setSubmitting(false);
                const estado = newPatient.status || newPatient.estado || '';
                this.validationStatus = estado.toLowerCase() === 'validado' ? 'validado' : estado.toLowerCase() === 'temporal' ? 'temporal' : '';
                this.notification.success('Paciente guardado correctamente');
                this.saved.emit(newPatient);
            },
            error: (err) => {
                this.setSubmitting(false);
                if (err?.error?.error?.code === 'PATIENT_DUPLICATED') {
                    const dniControl = this.editForm.get('dni');
                    if (dniControl) {
                        dniControl.markAsTouched();
                        dniControl.setErrors({ duplicateDni: true });
                    }
                }
                this.notification.error('No fue posible crear el paciente');
            }
        });
    }

    onCancel(): void {
        this.cancelled.emit();
    }

    onValidate(): void {
        const dni = this.editForm.get('dni')?.value;
        const sexo = this.editForm.get('sex')?.value;
        if (this.sinDni || !dni || !sexo) {
            this.notification.warning('Debe ingresar DNI y Sexo para validar');
            return;
        }
        this.isValidating = true;
        this.validatedInSession = false;
        this.patientsService.validatePatient(dni, sexo).subscribe({
            next: (validatedPatient) => {
                this.isValidating = false;
                this.validationStatus = 'validado';
                this.validatedInSession = true;
                this.editForm.patchValue({
                    dni: validatedPatient.dni || dni,
                    lastName: validatedPatient.lastName || '',
                    firstName: validatedPatient.firstName || '',
                    sex: validatedPatient.sex || sexo,
                    fechaNac: validatedPatient.fechaNac ? this.toDateInputValue(validatedPatient.fechaNac) : '',
                    cuil: validatedPatient.cuil || this.editForm.get('cuil')?.value || ''
                }, { emitEvent: false });
                this.notification.success('Paciente validado correctamente');
            },
            error: (err) => {
                this.isValidating = false;
                if (getHttpErrorCode(err) === 'PATIENT_VALIDATION_NOT_FOUND') {
                    this.validationStatus = 'temporal';
                    this.notification.warning('Persona no encontrada');
                } else {
                    this.notification.httpError(err);
                }
            }
        });
    }

    private toDateInputValue(date: Date): string {
        const d = new Date(date);
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${d.getFullYear()}-${mm}-${dd}`;
    }
}
