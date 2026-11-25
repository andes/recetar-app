import { Patient } from '@interfaces/patients';
import { PatientListItemComponent } from './patient-list-item.component';

describe('PatientListItemComponent', () => {
    let component: PatientListItemComponent;

    beforeEach(() => {
        component = new PatientListItemComponent();
    });

    it('muestra estado validado inline y obra social', () => {
        component.patient = Object.assign(new Patient('Perez', 'Juan', 'Masculino'), {
            status: 'validado',
            estado: 'validado',
            dni: '30123456',
            fechaNac: new Date(1990, 1, 1),
            obraSocial: { nombre: 'OSDE 210' },
        });

        expect(component.statusKey).toBe('validado');
        expect(component.statusIcon).toBe('verified_user');
        expect(component.obraSocialName).toBe('OSDE 210');
        expect(component.dniLabel).toBe('30.123.456');
        expect(component.age).not.toBeNull();
    });

    it('muestra temporal sin ícono y sin DNI en la meta', () => {
        component.patient = Object.assign(new Patient('Perez', 'Juan', 'Masculino'), {
            status: 'temporal',
            estado: 'temporal',
        });

        expect(component.statusKey).toBe('temporal');
        expect(component.statusIcon).toBeUndefined();
        expect(component.obraSocialName).toBe('');
        expect(component.dniLabel).toBe('Sin DNI');
    });

    it('no muestra estado ni obra social cuando no hay datos', () => {
        component.patient = new Patient('Perez', 'Juan', 'Masculino');

        expect(component.statusKey).toBe('');
        expect(component.statusIcon).toBeUndefined();
        expect(component.obraSocialName).toBe('');
    });
});
