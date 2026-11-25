import { Component, Inject, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Patient } from '@interfaces/patients';
import { EditPatientComponent } from '@shared/components/edit-patient/edit-patient.component';
import { UiAlertComponent, UiCardComponent } from '@shared/ui';
import { formatName } from '@utils/patient-format';
import { PatientDetailPanelComponent } from '../patient-detail-panel/patient-detail-panel.component';

export type PatientDetailDialogMode = 'detail' | 'edit';

export interface PatientDetailDialogData {
    patient: Patient;
    initialMode?: PatientDetailDialogMode;
}

export type PatientDetailDialogResult = Patient | undefined;

@Component({
    selector: 'app-patient-detail-dialog',
    templateUrl: './patient-detail-dialog.component.html',
    styleUrls: ['./patient-detail-dialog.component.sass'],
    standalone: true,
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        UiAlertComponent,
        UiCardComponent,
        PatientDetailPanelComponent,
        EditPatientComponent,
    ]
})
export class PatientDetailDialogComponent {
    @ViewChild(EditPatientComponent) editForm?: EditPatientComponent;

    readonly quickEditSubtitle = 'Edición rápida para datos principales del paciente';

    mode: PatientDetailDialogMode;
    isSavingEdit = false;
    editError: string | null = null;

    private readonly openedInEditMode: boolean;

    constructor(
        private dialogRef: MatDialogRef<PatientDetailDialogComponent, PatientDetailDialogResult>,
        @Inject(MAT_DIALOG_DATA) public data: PatientDetailDialogData,
    ) {
        this.openedInEditMode = data.initialMode === 'edit';
        this.mode = this.openedInEditMode ? 'edit' : 'detail';
    }

    get patient(): Patient {
        return this.data.patient;
    }

    get isEditMode(): boolean {
        return this.mode === 'edit';
    }

    get dialogTitle(): string {
        if (this.isEditMode) {
            return 'Editar paciente';
        }
        return formatName(this.patient, true) || 'Sin nombre';
    }

    get dialogSubtitle(): string {
        return this.isEditMode ? this.quickEditSubtitle : 'Datos del paciente';
    }

    close(): void {
        if (this.isSavingEdit) { return; }
        this.dialogRef.close();
    }

    edit(): void {
        this.editError = null;
        this.mode = 'edit';
    }

    cancelEdit(): void {
        if (this.isSavingEdit) { return; }
        this.editError = null;
        if (this.openedInEditMode) {
            this.dialogRef.close();
            return;
        }
        this.mode = 'detail';
    }

    saveEdit(): void {
        if (this.isSavingEdit) { return; }
        this.editForm?.onSubmit();
    }

    onSavingChange(saving: boolean): void {
        this.isSavingEdit = saving;
    }

    onEditErrorChange(message: string | null): void {
        this.editError = message;
    }

    onPatientSaved(updatedPatient: Patient): void {
        this.isSavingEdit = false;
        this.dialogRef.close(updatedPatient);
    }
}
