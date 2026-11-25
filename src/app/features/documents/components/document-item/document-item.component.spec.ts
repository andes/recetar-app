import { Prescriptions } from '@interfaces/prescriptions';
import AndesPrescriptions from '@interfaces/andesPrescriptions';
import { Certificate } from '@interfaces/certificate';
import type { Insumo } from '@services/stock.service';
import { DocumentItemComponent } from './document-item.component';

describe('DocumentItemComponent', () => {
    let component: DocumentItemComponent;

    beforeEach(() => {
        component = new DocumentItemComponent();
    });

    it('arma la meta de una receta local con paciente, DNI, fecha, productos y origen', () => {
        component.type = 'receta';
        component.document = {
            patient: { firstName: 'Matias', lastName: 'Chiappe', dni: '32056974' },
            supplies: [
                { supply: { name: 'Rosuvastatina 5 mg' }, quantity: 1 },
                { supply: { name: 'Ezetimibe 10 mg' }, quantity: 1 },
            ],
            status: 'pendiente',
            date: new Date('2027-01-10T00:00:00Z'),
            tratamientoProlongado: 3,
        } as unknown as Prescriptions;

        expect(component.title).toBe('Rosuvastatina 5 mg');
        expect(component.suppliesCount).toBe(2);
        expect(component.originLabel).toBe('RecetAR');
        expect(component.treatmentLabel).toBe('Tratamiento 3 meses');
        expect(component.metaItems.map((item) => item.value)).toEqual([
            'Chiappe, Matias',
            'DNI 32.056.974',
            'Receta',
            '2 productos',
            'RecetAR',
        ]);
    });

    it('usa el origen y el tipo de receta de Andes', () => {
        component.type = 'receta';
        component.document = {
            paciente: { apellido: 'Rimada', nombre: 'Vanesa', documento: '36256589' },
            medicamento: { concepto: { term: 'Enalapril' }, tipoReceta: 'triplicado', cantEnvases: 2 },
            estadoActual: { tipo: 'vigente' },
            fechaPrestacion: new Date('2026-12-01T00:00:00Z'),
        } as unknown as AndesPrescriptions;

        expect(component.title).toBe('Enalapril');
        expect(component.originLabel).toBe('Andes');
        expect(component.medicineType).toBe('triplicado');
        expect(component.suppliesCount).toBe(2);
        expect(component.metaItems.map((item) => item.value)).toEqual([
            'Rimada, Vanesa',
            'DNI 36.256.589',
            'Receta',
            '2 productos',
            'Andes',
        ]);
    });

    it('para certificados muestra solo paciente, DNI y fecha de creación', () => {
        component.type = 'certificados';
        component.document = {
            patient: { firstName: 'Maricel', lastName: 'Ojeda', dni: '28621437' },
            certificate: 'Reposo laboral',
            startDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
            cantDias: 7,
            createdAt: new Date('2026-12-02T00:00:00Z'),
        } as unknown as Certificate;

        expect(component.title).toBe('Reposo laboral');
        expect(component.statusLabel).toBe('Vigente');
        expect(component.metaItems.map((item) => item.value)).toEqual([
            'Ojeda, Maricel',
            'DNI 28.621.437',
            'Creado',
        ]);
        expect(component.metaItems.some((item) => item.date)).toBe(true);
    });

    it('para insumos arma la meta con código, especificación y alta, sin acciones', () => {
        component.type = 'insumos';
        component.document = {
            name: 'Sonda Foley',
            tipo: 'device',
            codigo: [{ valor: '4214' }],
            specification: '14 Fr',
            requiereEspecificacion: true,
            createdAt: new Date('2026-11-28T00:00:00Z'),
            status: 'active',
        } as Insumo;

        expect(component.title).toBe('Sonda Foley');
        expect(component.insumoTypeLabel).toBe('Dispositivo');
        expect(component.insumoCode).toBe('Código 4214');
        expect(component.insumoSpecification).toBe('14 Fr');
        expect(component.requiresSpecification).toBe(true);
        expect(component.hasActions).toBe(false);
        expect(component.metaItems.map((item) => item.value)).toEqual([
            'Código 4214',
            '14 Fr',
            'Alta',
        ]);
    });
});
