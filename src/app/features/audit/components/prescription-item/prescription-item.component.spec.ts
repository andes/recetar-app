import { Prescriptions } from '@interfaces/prescriptions';
import { PrescriptionItemComponent } from './prescription-item.component';

describe('PrescriptionItemComponent', () => {
    let component: PrescriptionItemComponent;

    beforeEach(() => {
        component = new PrescriptionItemComponent();
    });

    it('arma badges, título y meta de una receta dispensada', () => {
        component.prescription = {
            patient: { firstName: 'Vanesa', lastName: 'Rimada', dni: '36256589' },
            supplies: [
                { supply: { name: 'Losartán 50 mg' }, quantity: 1, duplicate: true },
                { supply: { name: 'Enalapril 10 mg' }, quantity: 1 },
            ],
            status: 'Dispensada',
            date: new Date(2026, 11, 1),
            dispensedAt: new Date(2026, 11, 2),
            professional: { businessName: 'Farm. Central' },
        } as unknown as Prescriptions;

        expect(component.title).toBe('Losartán 50 mg');
        expect(component.suppliesCount).toBe(2);
        expect(component.medicineType).toBe('duplicado');
        expect(component.suppliesLabel).toBe('2 productos');
        expect(component.canPrint).toBe(true);

        const meta = component.metaItems;
        expect(meta[0].date).toEqual(new Date(2026, 11, 1));
        expect(meta[0].value).toBe('');
        expect(meta.slice(1).map((item) => item.value)).toEqual([
            'Rimada, Vanesa',
            'DNI 36.256.589',
        ]);
    });

    it('marca sin dispensa y oculta la acción de imprimir cuando no corresponde', () => {
        component.prescription = {
            patient: { firstName: 'Matías', lastName: 'Chiappe', dni: '32056974' },
            supplies: [{ supply: { name: 'Amoxicilina 500 mg' }, quantity: 1 }],
            status: 'Vencida',
            date: new Date(2026, 10, 15),
            professional: { businessName: 'Dra. Ojeda, Maricel' },
        } as unknown as Prescriptions;

        expect(component.canPrint).toBe(false);
        expect(component.medicineType).toBeNull();

        const meta = component.metaItems;
        expect(meta[0].date).toEqual(new Date(2026, 10, 15));
        expect(meta[0].value).toBe('');
        expect(meta.slice(1).map((item) => item.value)).toEqual([
            'Chiappe, Matías',
            'DNI 32.056.974',
        ]);
        expect(meta.some((item) => item.value === 'Sin dispensa')).toBe(false);
        expect(meta.some((item) => item.value === 'Dra. Ojeda, Maricel')).toBe(false);
    });

    it('evita repetir color entre estado y tipo de receta', () => {
        component.prescription = {
            patient: { firstName: 'Matías', lastName: 'Chiappe' },
            supplies: [{ supply: { name: 'Enalapril 10 mg' }, quantity: 1, duplicate: true }],
            status: 'Pendiente',
            date: new Date(2026, 11, 1),
        } as unknown as Prescriptions;

        expect(component.medicineTypeVariant).toBe('neutral');
        expect(component.suppliesVariant).toBe('info');
    });
});
