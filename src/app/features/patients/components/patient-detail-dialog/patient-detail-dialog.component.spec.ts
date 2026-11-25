import { Patient } from '@interfaces/patients';
import { PatientDetailDialogComponent, PatientDetailDialogData } from './patient-detail-dialog.component';

describe('PatientDetailDialogComponent', () => {
    let component: PatientDetailDialogComponent;
    let dialogRef: { close: jasmine.Spy; disableClose: boolean };
    let patient: Patient;

    function createComponent(initialMode?: 'detail' | 'edit'): PatientDetailDialogComponent {
        const data: PatientDetailDialogData = { patient, initialMode };
        return new PatientDetailDialogComponent(dialogRef as any, data);
    }

    beforeEach(() => {
        dialogRef = { close: jasmine.createSpy('close'), disableClose: false };
        patient = Object.assign(new Patient('Chiappe', 'Matías Nicolás', 'Masculino'), {
            nombreAutopercibido: 'Matito',
        });
        component = createComponent();
    });

    it('expone el paciente recibido por datos del diálogo', () => {
        expect(component.patient.lastName).toBe('Chiappe');
    });

    it('inicia en modo detalle con el nombre visible como título', () => {
        expect(component.mode).toBe('detail');
        expect(component.dialogTitle).toBe('Matito Chiappe');
        expect(component.dialogSubtitle).toBe('Datos del paciente');
    });

    it('permite abrir el diálogo directamente en modo edición', () => {
        const editComponent = createComponent('edit');

        expect(editComponent.mode).toBe('edit');
        expect(editComponent.dialogTitle).toBe('Editar paciente');
        expect(editComponent.dialogSubtitle).toBe('Edición rápida para datos principales del paciente');
        expect(editComponent.quickEditSubtitle).toBe('Edición rápida para datos principales del paciente');
    });

    it('cambia a modo edición sin cerrar el diálogo', () => {
        component.edit();

        expect(component.mode).toBe('edit');
        expect(component.dialogTitle).toBe('Editar paciente');
        expect(dialogRef.close).not.toHaveBeenCalled();
    });

    it('vuelve al modo detalle al cancelar una edición iniciada desde el detalle', () => {
        component.edit();
        component.onEditErrorChange('Error al guardar');

        component.cancelEdit();

        expect(component.mode).toBe('detail');
        expect(component.editError).toBeNull();
        expect(dialogRef.close).not.toHaveBeenCalled();
    });

    it('cierra el diálogo al cancelar si se abrió directamente en edición', () => {
        const editComponent = createComponent('edit');

        editComponent.cancelEdit();

        expect(dialogRef.close).toHaveBeenCalledWith();
    });

    it('delega el guardado en el formulario de edición', () => {
        const editForm = { onSubmit: jasmine.createSpy('onSubmit') };
        (component as any).editForm = editForm;

        component.saveEdit();

        expect(editForm.onSubmit).toHaveBeenCalled();
    });

    it('bloquea el cierre mientras se guarda', () => {
        component.onSavingChange(true);

        expect(component.isSavingEdit).toBeTrue();

        component.close();
        expect(dialogRef.close).not.toHaveBeenCalled();

        component.onSavingChange(false);
        expect(component.isSavingEdit).toBeFalse();
    });

    it('cierra con el paciente actualizado cuando el guardado fue exitoso', () => {
        const updatedPatient = Object.assign(new Patient('Chiappe', 'Matías Nicolás', 'Masculino'), {
            _id: patient._id,
            nombreAutopercibido: 'Matito',
        });

        component.onPatientSaved(updatedPatient);

        expect(dialogRef.close).toHaveBeenCalledWith(updatedPatient);
    });

    it('expone el error de guardado para mostrarlo dentro del modal', () => {
        component.onEditErrorChange('No se pudo guardar');

        expect(component.editError).toBe('No se pudo guardar');
    });
});
