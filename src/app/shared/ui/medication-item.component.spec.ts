import { VademecumEntry } from '@interfaces/vademecum';
import { PrescriptionItemResult, FrequentMedication } from '@shared/models/medication.types';
import { MedicationItemComponent } from './medication-item.component';

describe('MedicationItemComponent', () => {
    let component: MedicationItemComponent;

    beforeEach(() => {
        component = new MedicationItemComponent();
    });

    it('arma el ítem de búsqueda de un medicamento comercial', () => {
        component.medication = {
            nombre: 'Rosuvastatina 5 mg',
            droga_descrip: 'Rosuvastatina cálcica',
            potencia: '5 mg',
            accion_descrip: 'Hipolipemiante',
            presentacion: '30 comprimidos',
            precio: 12450,
        } as unknown as VademecumEntry;
        component.variant = 'search';

        expect(component.medName).toBe('Rosuvastatina 5 mg');
        expect(component.kindLabel).toBe('Comercial');
        expect(component.medSearchDetail).toBe('Rosuvastatina cálcica 5 mg · Hipolipemiante · 30 comprimidos');
        expect(component.medPriceLabel).toBe('$12450.00');
    });

    it('identifica un medicamento genérico', () => {
        component.medication = {
            kind: 'generic',
            concept: { term: 'Rosuvastatina', fsn: 'Rosuvastatina (producto)' },
        } as unknown as PrescriptionItemResult;

        expect(component.kindLabel).toBe('Genérico');
        expect(component.medSearchDetail).toBe('Rosuvastatina (producto)');
    });

    it('identifica un frecuente comercial', () => {
        component.medication = {
            kind: 'commercial',
            name: 'Actron 600',
            presentation: '20 comprimidos',
            price: 5000,
        } as unknown as FrequentMedication;

        expect(component.kindLabel).toBe('Comercial');
        expect(component.medPriceLabel).toBe('$5000.00');
    });
});
