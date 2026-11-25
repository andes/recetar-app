import { Prescriptions } from '@interfaces/prescriptions';
import { DispenseItemComponent } from './dispense-item.component';

describe('DispenseItemComponent', () => {
    let component: DispenseItemComponent;

    beforeEach(() => {
        component = new DispenseItemComponent();
    });

    it('arma badges distintos y la meta de una receta pendiente', () => {
        const date = new Date(Date.now() - 27 * 24 * 60 * 60 * 1000);
        component.prescription = {
            patient: { firstName: 'Vanesa', lastName: 'Rimada', dni: '36256589' },
            supplies: [{ supply: { name: 'Enalapril 10 mg' }, quantity: 1, duplicate: true }],
            status: 'Pendiente',
            date,
        } as unknown as Prescriptions;

        expect(component.badges.map((badge) => badge.label)).toEqual([
            'Pendiente',
            'Duplicado',
            'Vence en 3 días',
        ]);
        expect(new Set(component.badges.map((badge) => badge.variant)).size).toBe(3);
        expect(component.metaItems.map((item) => item.value)).toEqual([
            'Rimada, Vanesa',
            'DNI 36.256.589',
            'Receta',
            'Vence',
        ]);
    });

    it('muestra la fecha de dispensa y deshacer cuando corresponde', () => {
        component.prescription = {
            patient: { firstName: 'Matías', lastName: 'Chiappe', dni: '32056974' },
            supplies: [{ supply: { name: 'Ibupirac 600 mg' }, quantity: 1 }],
            status: 'Dispensada',
            date: new Date(2026, 11, 2),
            dispensedAt: new Date(),
        } as unknown as Prescriptions;

        expect(component.badges.map((badge) => badge.label)).toEqual(['Dispensada']);
        expect(component.canCancelDispense).toBe(true);
        expect(component.metaItems.map((item) => item.value)).toEqual([
            'Chiappe, Matías',
            'DNI 32.056.974',
            'Receta',
            'Dispensada',
        ]);
    });
});
