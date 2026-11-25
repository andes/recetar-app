import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormControl, Validators, ValidatorFn, AbstractControl } from '@angular/forms';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { VademecumService, VademecumPaginatedResponse } from '@services/vademecum.service';
import { StockService, Insumo } from '@services/stock.service';
import { VademecumEntry } from '@interfaces/vademecum';
import { NotificationService } from '@shared/services/notification.service';
import { Subject, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, catchError, takeUntil } from 'rxjs/operators';
import { FrequencyTrackerService } from '@shared/services/frequency-tracker.service';
import { FrequentMedication, MedicationItem, toFrequentMedication, fromFrequentMedication } from '@shared/models/medication.types';
import { UiEmptyStateComponent } from '@shared/ui/empty-state.component';
import { UiSearchBarComponent } from '@shared/ui/search-bar.component';
import { UiSectionDividerComponent } from '@shared/ui/section-divider.component';
import { UiCardComponent } from '@shared/ui/card.component';
import { UiListItemComponent } from '@shared/ui/list-item.component';
import { UiBadgeChipComponent } from '@shared/ui/badge-chip.component';
import { UiMedAvatarComponent } from '@shared/ui/med-avatar.component';
import { MedicationItemComponent } from '@shared/ui/medication-item.component';
import { OsSearchComponent } from '@shared/components/os-search/os-search.component';
import { FormFieldComponent } from '@shared/components/form-field/form-field.component';

function noWhitespaceValidator(): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
        if (!control.value) { return null; }
        const isWhitespace = (control.value || '').trim().length === 0;
        return isWhitespace ? { 'whitespace': { value: control.value } } : null;
    };
}

@Component({
    standalone: true,
    selector: 'app-medication-search',
    templateUrl: './medication-search.component.html',
    styleUrls: ['./medication-search.component.sass'],
    imports: [
        CommonModule,
        ReactiveFormsModule,
        MatPaginatorModule,
        MatIconModule,
        MatButtonModule,
        MatSlideToggleModule,
        MatTooltipModule,
        UiEmptyStateComponent,
        UiSearchBarComponent,
        UiSectionDividerComponent,
        UiCardComponent,
        UiListItemComponent,
        UiBadgeChipComponent,
        UiMedAvatarComponent,
        MedicationItemComponent,
        OsSearchComponent,
        FormFieldComponent,
    ],
})
export class MedicationSearchComponent implements OnInit, OnDestroy, OnChanges {
    @Input() disabled = false;
    @Input() simplified = false;
    @Input() editMedicationIndex: number | null = null;
    @Input() editMedication: MedicationItem | null = null;
    @Input() patientObraSocial: { nombre?: string; codigoPuco?: number; numeroAfiliado?: string } | null = null;
    @Input() patientDni: string | null = null;
    @Input() patientSex: string | null = null;
    @Input() patientObrasSociales: { nombre: string; codigoPuco: number }[] = [];
    @Input() magistralFromAndes = false;
    @Output() medicationAdded = new EventEmitter<MedicationItem>();
    @Output() medicationUpdated = new EventEmitter<{ item: MedicationItem; index: number }>();
    @Output() editCancelled = new EventEmitter<void>();

    medSearchForm: FormGroup;

    filteredMedications: VademecumEntry[] = [];
    frequentMedications: FrequentMedication[] = [];
    showMedResults = false;
    isSearchingMed = false;
    medNotFound = false;

    // Magistral (insumos de ANDES con tipo=magistral, o carga manual)
    magistralMode = false;
    magistralResults: Insumo[] = [];
    pendingMagistral: Insumo | null = null;
    magistralNotFound = false;
    magistralManual = false;
    manualMagistralCtrl: FormControl;

    pendingMedication: VademecumEntry | null = null;
    showMedDetail = false;

    detailForm: FormGroup;
    medDuplicate = false;
    medTriplicate = false;
    readonly treatmentPresets = [3, 6, 12];
    readonly treatmentMin = 2;
    readonly treatmentMax = 12;
    readonly treatmentOptions: Array<{ value: string; label: string }> = [
        { value: 'none', label: 'Sin tratamiento' },
        { value: '3', label: '3 meses' },
        { value: '6', label: '6 meses' },
        { value: '12', label: '12 meses' },
        { value: 'custom', label: 'Personalizado' },
    ];

    obraSocialInfo: { nombre: string; codigoPuco: number; numeroAfiliado: string } | null = null;

    currentPage = 0;
    pageSize = 10;
    totalResults = 0;

    @ViewChild(MatPaginator) paginator: MatPaginator | undefined;

    get showFrequentMedications(): boolean {
        return !this.simplified && !this.magistralMode && !this.showMedResults && !this.isSearchingMed && !this.medNotFound;
    }

    get medicationCtrl(): FormControl {
        return this.medSearchForm?.get('medication') as FormControl;
    }

    get displayName(): string {
        if (this.pendingMagistral) {
            return this.pendingMagistral.name || this.pendingMagistral.nombre || this.pendingMagistral.insumo || '';
        }
        return this.pendingMedication?.nombre || '';
    }

    private destroy$ = new Subject<void>();

    constructor(
        private fb: FormBuilder,
        private vademecumService: VademecumService,
        private stockService: StockService,
        private frequencyTracker: FrequencyTrackerService,
        private notification: NotificationService,
    ) { }

    ngOnInit(): void {
        this.medSearchForm = this.fb.group({ medication: [''] });
        this.detailForm = this.fb.group({
            quantity: [1, [Validators.required, Validators.min(1)]],
            diagnostic: this.simplified ? [''] : ['', [Validators.required, noWhitespaceValidator()]],
            indication: [''],
            serie: [{ value: '', disabled: true }],
            numero: [{ value: '', disabled: true }],
            tratamiento: ['none'],
            treatmentMonths: [{ value: 3, disabled: true }],
        });
        this.manualMagistralCtrl = new FormControl('', [Validators.required, noWhitespaceValidator()]);
        this.frequentMedications = this.loadFrequentMedications();

        this.detailForm.get('tratamiento')!.valueChanges.pipe(
            takeUntil(this.destroy$)
        ).subscribe((value: string) => this.updateTreatmentMonthsControl(value));

        if (this.editMedication) {
            this.enterEditMode(this.editMedication);
        }

        this.medSearchForm.get('medication')!.valueChanges.pipe(
            debounceTime(300),
            distinctUntilChanged(),
            takeUntil(this.destroy$)
        ).subscribe((term: string) => {
            if (typeof term === 'string' && term.length > 2) {
                this.isSearchingMed = true;
                this.showMedResults = true;
                this.medNotFound = false;
                this.magistralNotFound = false;
                this.currentPage = 0;
                if (this.magistralMode) {
                    if (this.magistralFromAndes && !this.magistralManual) {
                        this.doMagistralSearch(term);
                    } else {
                        this.isSearchingMed = false;
                        this.showMedResults = false;
                    }
                } else {
                    this.doSearch(term);
                }
            } else {
                this.filteredMedications = [];
                this.magistralResults = [];
                this.showMedResults = false;
                this.medNotFound = false;
                this.magistralNotFound = false;
                this.isSearchingMed = false;
                this.totalResults = 0;
            }
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['editMedication']?.currentValue && !changes['editMedication'].firstChange) {
            this.enterEditMode(this.editMedication!);
        }
        if (changes['magistralFromAndes'] && !changes['magistralFromAndes'].firstChange && this.magistralMode && !this.showMedDetail) {
            this.magistralManual = !this.magistralFromAndes;
        }
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    onPageChange(event: PageEvent): void {
        this.currentPage = event.pageIndex;
        this.pageSize = event.pageSize;
        this.isSearchingMed = true;
        const term = this.medSearchForm.get('medication')!.value;
        if (typeof term === 'string') {
            this.doSearch(term);
        }
    }

    onMagistralToggle(checked: boolean): void {
        this.magistralMode = checked;
        this.magistralManual = checked ? !this.magistralFromAndes : false;
        this.pendingMedication = null;
        this.pendingMagistral = null;
        this.showMedDetail = false;
        this.showMedResults = false;
        this.medNotFound = false;
        this.magistralNotFound = false;
        this.filteredMedications = [];
        this.magistralResults = [];
        this.totalResults = 0;
        this.medSearchForm.get('medication')!.setValue('', { emitEvent: false });
        this.manualMagistralCtrl.reset('');
        this.setTriplicateFieldsEnabled(false);
        this.applyTreatment(undefined);
        this.detailForm.reset({ quantity: 1, diagnostic: '', indication: '', serie: '', numero: '', tratamiento: 'none', treatmentMonths: 3 });
    }

    startManualMagistral(): void {
        this.magistralManual = true;
        this.showMedResults = false;
        this.isSearchingMed = false;
        this.magistralNotFound = false;
        this.manualMagistralCtrl.reset('');
    }

    proceedManualMagistral(): void {
        if (this.manualMagistralCtrl.invalid) {
            this.manualMagistralCtrl.markAsTouched();
            return;
        }
        const name = (this.manualMagistralCtrl.value || '').trim();
        this.pendingMagistral = { name, insumo: name, nombre: name, type: 'magistral' };
        this.pendingMedication = null;
        this.showMedDetail = true;
        this.medDuplicate = false;
        this.medTriplicate = false;
        this.obraSocialInfo = null;
        this.setTriplicateFieldsEnabled(false);
        this.applyTreatment(undefined);
        this.detailForm.reset({ quantity: 1, diagnostic: '', indication: '', serie: '', numero: '', tratamiento: 'none', treatmentMonths: 3 });
    }

    private doSearch(term: string): void {
        const offset = this.currentPage * this.pageSize;

        this.vademecumService.searchMedications(term, offset, this.pageSize).pipe(
            takeUntil(this.destroy$),
            catchError(() => of({ results: [], total: 0 } as VademecumPaginatedResponse))
        ).subscribe((data: VademecumPaginatedResponse) => {
            this.isSearchingMed = false;
            this.filteredMedications = data.results;
            this.totalResults = data.total;
            this.showMedResults = data.results.length > 0;
            this.medNotFound = data.results.length === 0;
        });
    }

    private doMagistralSearch(term: string): void {
        this.stockService.search(term, 'magistral').pipe(
            takeUntil(this.destroy$),
            catchError(() => of([] as Insumo[]))
        ).subscribe((data: Insumo[]) => {
            this.isSearchingMed = false;
            this.magistralResults = data;
            this.showMedResults = data.length > 0;
            this.magistralNotFound = data.length === 0;
        });
    }

    private enterEditMode(medication: MedicationItem): void {
        if (medication.type === 'magistral') {
            this.magistralMode = true;
            this.magistralManual = !medication.magistral?._id;
            this.pendingMedication = null;
            this.pendingMagistral = {
                _id: medication.magistral?._id,
                name: medication.magistral?.nombre || '',
                insumo: medication.magistral?.nombre || '',
                nombre: medication.magistral?.nombre || '',
                type: 'magistral',
            };
            this.showMedDetail = true;
            this.medDuplicate = medication.duplicate;
            this.medTriplicate = medication.triplicate;
            this.applyTreatment(medication.tratamientoProlongado);
            if (medication.triplicate) { this.setTriplicateFieldsEnabled(true); }
            this.obraSocialInfo = null;
            this.detailForm.patchValue({
                quantity: medication.quantity,
                diagnostic: medication.diagnostic,
                indication: medication.indication,
                serie: medication.serie || '',
                numero: medication.numero || '',
            });
            return;
        }

        if (!medication.supply) {
            this.pendingMedication = null;
            this.pendingMagistral = null;
            this.showMedDetail = false;
            this.medDuplicate = false;
            this.medTriplicate = false;
            this.setTriplicateFieldsEnabled(false);
            return;
        }
        this.pendingMedication = medication.supply;
        this.showMedDetail = true;
        this.medDuplicate = medication.duplicate;
        this.medTriplicate = medication.triplicate;
        this.applyTreatment(medication.tratamientoProlongado);
        if (medication.triplicate) {
            this.setTriplicateFieldsEnabled(true);
        }
        const medHasOs = !!medication.obraSocial?.nombre;
        this.obraSocialInfo = medHasOs
            ? { nombre: medication.obraSocial!.nombre!, codigoPuco: medication.obraSocial!.codigoPuco ?? 0, numeroAfiliado: medication.obraSocial!.numeroAfiliado || '' }
            : this.patientObraSocial?.nombre
                ? { nombre: this.patientObraSocial.nombre, codigoPuco: this.patientObraSocial.codigoPuco ?? 0, numeroAfiliado: this.patientObraSocial.numeroAfiliado || '' }
                : null;
        this.detailForm.patchValue({
            quantity: medication.quantity,
            diagnostic: medication.diagnostic,
            indication: medication.indication,
            serie: medication.serie || '',
            numero: medication.numero || '',
        });
    }

    selectMedication(result: VademecumEntry): void {
        this.showMedResults = false;
        this.medNotFound = false;
        this.pendingMedication = result;
        this.pendingMagistral = null;
        this.showMedDetail = true;
        this.medDuplicate = false;
        this.medTriplicate = false;
        this.applyTreatment(undefined);
        this.obraSocialInfo = null;
        this.setTriplicateFieldsEnabled(false);
        this.detailForm.reset({
            quantity: 1,
            diagnostic: '',
            indication: '',
            serie: '',
            numero: '',
            tratamiento: 'none',
            treatmentMonths: 3,
        });
    }

    selectMagistral(item: Insumo): void {
        this.showMedResults = false;
        this.magistralNotFound = false;
        this.pendingMagistral = item;
        this.pendingMedication = null;
        this.showMedDetail = true;
        this.medDuplicate = false;
        this.medTriplicate = false;
        this.applyTreatment(undefined);
        this.obraSocialInfo = null;
        this.setTriplicateFieldsEnabled(false);
        this.detailForm.reset({
            quantity: 1,
            diagnostic: '',
            indication: '',
            serie: '',
            numero: '',
            tratamiento: 'none',
            treatmentMonths: 3,
        });
    }

    onTriplicateChange(checked: boolean): void {
        this.medTriplicate = checked;
        if (checked) {
            this.medDuplicate = false;
            this.setTriplicateFieldsEnabled(true);
        } else {
            this.setTriplicateFieldsEnabled(false);
        }
    }

    onDuplicateChange(checked: boolean): void {
        this.medDuplicate = checked;
        if (checked) {
            this.medTriplicate = false;
            this.setTriplicateFieldsEnabled(false);
        }
    }

    private setTriplicateFieldsEnabled(enabled: boolean): void {
        const serie = this.detailForm.get('serie')!;
        const numero = this.detailForm.get('numero')!;
        if (enabled) {
            serie.enable();
            serie.setValidators([Validators.required, Validators.maxLength(1), Validators.pattern('^[a-zA-Z]$')]);
            serie.markAsUntouched();
            numero.enable();
            numero.setValidators([Validators.required]);
            numero.markAsUntouched();
        } else {
            serie.disable();
            serie.clearValidators();
            serie.reset();
            numero.disable();
            numero.clearValidators();
            numero.reset();
        }
        serie.updateValueAndValidity();
        numero.updateValueAndValidity();
    }

    private updateTreatmentMonthsControl(value: string): void {
        const months = this.detailForm.get('treatmentMonths')!;
        if (value === 'custom') {
            months.enable();
            months.setValidators([
                Validators.required,
                Validators.min(this.treatmentMin),
                Validators.max(this.treatmentMax),
            ]);
        } else {
            months.disable();
            months.clearValidators();
        }
        months.updateValueAndValidity();
    }

    private applyTreatment(meses?: number): void {
        const tratamiento = this.detailForm.get('tratamiento');
        const months = this.detailForm.get('treatmentMonths');
        if (meses == null) {
            tratamiento?.setValue('none', { emitEvent: false });
            this.updateTreatmentMonthsControl('none');
            months?.setValue(3, { emitEvent: false });
            return;
        }
        if (this.treatmentPresets.includes(meses)) {
            tratamiento?.setValue(String(meses), { emitEvent: false });
            this.updateTreatmentMonthsControl(String(meses));
            months?.setValue(meses, { emitEvent: false });
        } else {
            tratamiento?.setValue('custom', { emitEvent: false });
            this.updateTreatmentMonthsControl('custom');
            months?.setValue(meses, { emitEvent: false });
        }
    }

    private resolveTreatmentMonths(): number | undefined {
        const value = this.detailForm.get('tratamiento')?.value;
        if (!value || value === 'none') { return undefined; }
        if (value === 'custom') {
            const months = Number(this.detailForm.get('treatmentMonths')?.value);
            return Number.isFinite(months) ? months : undefined;
        }
        return Number(value);
    }

    selectFrequentMedication(med: FrequentMedication): void {
        const result = fromFrequentMedication(med);
        if ('entry' in result) {
            this.selectMedication(result.entry);
        }
    }

    confirmMedication(): void {
        if (this.magistralMode) {
            this.confirmMagistral();
            return;
        }

        if (!this.pendingMedication) { return; }

        if (this.simplified) {
            const quantity = this.detailForm.get('quantity')!.value || 1;
            const entry = this.pendingMedication;
            const item: MedicationItem = {
                supply: entry,
                quantity,
                packageQuantity: 1,
                diagnostic: '',
                indication: '',
                duplicate: false,
                triplicate: false,
                serie: '',
                numero: '',
            };
            this.recordFrequencyAndNotify(toFrequentMedication({ kind: 'commercial', entry }), item, entry.nombre);
            return;
        }

        if (this.detailForm.invalid) {
            this.detailForm.markAllAsTouched();
            return;
        }

        const fv = this.detailForm.value;
        const detail = {
            quantity: fv.quantity || 1,
            packageQuantity: 1,
            diagnostic: fv.diagnostic || '',
            indication: fv.indication || '',
            duplicate: this.medDuplicate,
            triplicate: this.medTriplicate,
            tratamientoProlongado: this.resolveTreatmentMonths(),
            serie: fv.serie || '',
            numero: fv.numero || '',
            obraSocial: !this.obraSocialInfo?.nombre
                ? undefined
                : {
                    nombre: this.obraSocialInfo.nombre,
                    codigoPuco: this.obraSocialInfo.codigoPuco,
                    numeroAfiliado: this.obraSocialInfo.numeroAfiliado,
                },
        };

        const entry = this.pendingMedication;
        const item: MedicationItem = { supply: entry, ...detail };
        this.emitAndNotify(item, entry);
    }

    private confirmMagistral(): void {
        if (!this.pendingMagistral) { return; }
        if (this.detailForm.invalid) {
            this.detailForm.markAllAsTouched();
            return;
        }

        const fv = this.detailForm.value;
        const item: MedicationItem = {
            type: 'magistral',
            magistral: {
                _id: this.pendingMagistral._id,
                nombre: this.displayName,
            },
            quantity: fv.quantity || 1,
            packageQuantity: 1,
            diagnostic: fv.diagnostic || '',
            indication: fv.indication || '',
            duplicate: this.medDuplicate,
            triplicate: this.medTriplicate,
            tratamientoProlongado: this.resolveTreatmentMonths(),
            serie: fv.serie || '',
            numero: fv.numero || '',
        };

        const name = this.displayName;
        if (this.editMedicationIndex != null && this.editMedication) {
            this.notification.success('Medicamento actualizado');
            this.medicationUpdated.emit({ item, index: this.editMedicationIndex });
        } else {
            this.notification.success(this.addedMedicationMsg(name));
            this.medicationAdded.emit(item);
        }
        this.cancelMedicationDetail();
    }

    private recordFrequencyAndNotify(
        frequent: FrequentMedication,
        item: MedicationItem,
        displayName: string,
    ): void {
        this.frequencyTracker.recordUsage(
            'prescriptions',
            frequent.id,
            frequent as unknown as Record<string, unknown>,
        );
        this.frequentMedications = this.loadFrequentMedications();
        if (this.editMedicationIndex != null && this.editMedication) {
            this.notification.success('Medicamento actualizado');
            this.medicationUpdated.emit({ item, index: this.editMedicationIndex });
        } else {
            this.notification.success(this.addedMedicationMsg(displayName));
            this.medicationAdded.emit(item);
        }
        this.cancelMedicationDetail();
    }

    private emitAndNotify(item: MedicationItem, entry: VademecumEntry): void {
        const frequent = toFrequentMedication({
            kind: 'commercial',
            entry,
        });
        this.recordFrequencyAndNotify(frequent, item, entry.nombre);
    }

    cancelMedicationDetail(): void {
        if (this.editMedicationIndex != null) {
            this.editCancelled.emit();
        }
        this.pendingMedication = null;
        this.pendingMagistral = null;
        this.showMedDetail = false;
    }

    onOsChanged(data: { nombre: string; codigoPuco: number; numeroAfiliado: string } | null): void {
        this.obraSocialInfo = data;
    }

    private loadFrequentMedications(): FrequentMedication[] {
        return this.frequencyTracker.getTopFrequent('prescriptions')
            .map(r => r.data as unknown as FrequentMedication)
            .filter(m => m.kind === 'commercial' && m.name);
    }

    private addedMedicationMsg(_name: string): string {
        return 'Medicamento agregado a la receta';
    }

    trackByMed(index: number, item: VademecumEntry): string {
        return 'vad' + item.id;
    }

    trackByMagistral(index: number, item: Insumo): string {
        return item._id || item.name || String(index);
    }

    magistralName(item: Insumo): string {
        return item.name || item.nombre || item.insumo;
    }

    magistralMeta(item: Insumo): string {
        return item.specification || item.description || 'Preparado magistral';
    }

    trackByFreqMed(index: number, item: FrequentMedication): string {
        return item.id;
    }
}
