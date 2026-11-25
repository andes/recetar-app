import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder } from '@angular/forms';
import { Subject } from 'rxjs';
import { Patient } from '@interfaces/patients';
import { EditPatientComponent } from './edit-patient.component';

describe('EditPatientComponent', () => {
    let component: EditPatientComponent;
    let patientsService: {
        updatePatient: jasmine.Spy;
        updateValidatedPatient: jasmine.Spy;
    };
    let notification: {
        success: jasmine.Spy;
        error: jasmine.Spy;
        warning: jasmine.Spy;
        httpError: jasmine.Spy;
    };
    let patient: Patient;

    beforeEach(() => {
        patient = new Patient('Chiappe', 'Matías Nicolás', 'Masculino', 'validado', '30123456', undefined, 'patient-1');
        patientsService = {
            updatePatient: jasmine.createSpy('updatePatient'),
            updateValidatedPatient: jasmine.createSpy('updateValidatedPatient'),
        };
        notification = {
            success: jasmine.createSpy('success'),
            error: jasmine.createSpy('error'),
            warning: jasmine.createSpy('warning'),
            httpError: jasmine.createSpy('httpError'),
        };

        component = new EditPatientComponent(
            new FormBuilder(),
            patientsService as any,
            notification as any,
            { open: jasmine.createSpy('open') } as any,
        );
        component.mode = 'edit';
        component.patient = patient;
        component.ngOnInit();
    });

    it('muestra el loading en el guardado y emite el paciente actualizado', () => {
        const response$ = new Subject<Patient>();
        const savingEvents: boolean[] = [];
        const savedSpy = spyOn(component.saved, 'emit');
        patientsService.updatePatient.and.returnValue(response$.asObservable());
        component.savingChange.subscribe((saving) => savingEvents.push(saving));

        component.onSubmit();

        expect(component.isSubmit).toBeTrue();
        expect(savingEvents).toEqual([true]);

        const updatedPatient = Object.assign(new Patient('Chiappe', 'Matías Nicolás', 'Masculino'), {
            _id: 'patient-1',
            nombreAutopercibido: 'Matito',
        });
        response$.next(updatedPatient);

        expect(component.isSubmit).toBeFalse();
        expect(savingEvents).toEqual([true, false]);
        expect(savedSpy).toHaveBeenCalledWith(updatedPatient);
    });

    it('guarda el error para mostrarlo inline y no dispara snackbar cuando inlineErrors está activo', () => {
        const response$ = new Subject<Patient>();
        const errors: (string | null)[] = [];
        patientsService.updatePatient.and.returnValue(response$.asObservable());
        component.inlineErrors = true;
        component.saveErrorChange.subscribe((message) => errors.push(message));

        component.onSubmit();
        response$.error(new HttpErrorResponse({ status: 500, statusText: 'Server Error' }));

        expect(component.isSubmit).toBeFalse();
        expect(component.saveError).toBeTruthy();
        expect(errors[errors.length - 1]).toBe(component.saveError);
        expect(notification.httpError).not.toHaveBeenCalled();
    });

    it('mantiene el snackbar de error cuando no está en modo inline', () => {
        const response$ = new Subject<Patient>();
        patientsService.updatePatient.and.returnValue(response$.asObservable());

        component.onSubmit();
        const error = new HttpErrorResponse({ status: 500, statusText: 'Server Error' });
        response$.error(error);

        expect(component.isSubmit).toBeFalse();
        expect(notification.httpError).toHaveBeenCalledWith(error);
    });

    it('no intenta guardar si el paciente no tiene identificador', () => {
        component.patient = Object.assign(new Patient('Chiappe', 'Matías Nicolás', 'Masculino', 'validado', '30123456'), {
            _id: undefined,
        });
        component.inlineErrors = true;

        component.onSubmit();

        expect(component.isSubmit).toBeFalse();
        expect(patientsService.updatePatient).not.toHaveBeenCalled();
        expect(component.saveError).toBe('No se puede editar este paciente porque no tiene identificador.');
    });

    it('bloquea el cambio de modo de DNI en pacientes validados', () => {
        expect(component.isDniModeLocked).toBeTrue();

        component.onDniModeChange('sin-dni');

        expect(component.dniMode).toBe('con-dni');
    });

    it('permite cambiar el modo de DNI cuando el paciente no está validado', () => {
        component.validationStatus = 'temporal';
        component.editForm.get('dni')?.enable({ emitEvent: false });

        component.onDniModeChange('sin-dni');

        expect(component.isDniModeLocked).toBeFalse();
        expect(component.dniMode).toBe('sin-dni');
    });
});
