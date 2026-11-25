import { buildAndesMedicationDetail, buildLocalMedicationDetail } from './medication-detail.util';

describe('medication-detail.util', () => {
    describe('buildLocalMedicationDetail', () => {
        it('arma droga + potencia · acción · presentación con el formato nuevo', () => {
            const detail = buildLocalMedicationDetail({
                activePrinciple: 'Ibuprofeno',
                power: '600 mg',
                actionDesc: 'Antiinflamatorio',
                firstPresentation: '20 comprimidos',
            });

            expect(detail).toBe('Ibuprofeno 600 mg · Antiinflamatorio · 20 comprimidos');
        });

        it('usa los campos legacy y descarta valores numéricos como firstPresentation', () => {
            const detail = buildLocalMedicationDetail({
                droga_descrip: 'Enalapril',
                potencia: '10 mg',
                accion_descrip: 'IECA',
                firstPresentation: '1',
                presentacion: '30 comprimidos',
            });

            expect(detail).toBe('Enalapril 10 mg · IECA · 30 comprimidos');
        });

        it('no duplica la potencia si ya viene incluida en el principio activo', () => {
            const detail = buildLocalMedicationDetail({
                activePrinciple: 'Rosuvastatina 5 mg',
                power: '5 mg',
                firstPresentation: '30 comprimidos',
            });

            expect(detail).toBe('Rosuvastatina 5 mg · 30 comprimidos');
        });

        it('devuelve vacío cuando solo hay valores numéricos o faltantes', () => {
            const detail = buildLocalMedicationDetail({
                activePrinciple: '',
                power: '',
                actionDesc: '',
                firstPresentation: '1',
                quantityPresentation: 1,
            });

            expect(detail).toBe('');
        });

        it('devuelve "Medicamento magistral" para un supply magistral', () => {
            const detail = buildLocalMedicationDetail({
                type: 'magistral',
                name: 'Crema magistral',
            });

            expect(detail).toBe('Medicamento magistral');
        });

        it('devuelve vacío si no hay supply', () => {
            expect(buildLocalMedicationDetail(null)).toBe('');
            expect(buildLocalMedicationDetail(undefined)).toBe('');
        });
    });

    describe('buildAndesMedicationDetail', () => {
        it('muestra FSN y presentación cuando aportan distinto del título', () => {
            const detail = buildAndesMedicationDetail({
                concepto: {
                    term: 'Enalapril 10 mg',
                    fsn: 'Enalapril 10 mg oral tablet',
                },
                presentacion: 'Caja x 30',
            });

            expect(detail).toBe('Enalapril 10 mg oral tablet · Caja x 30');
        });

        it('omite el FSN si repite el título y descarta presentación numérica', () => {
            const detail = buildAndesMedicationDetail({
                concepto: {
                    term: 'Enalapril 10 mg',
                    fsn: 'Enalapril 10 mg',
                },
                presentacion: '1',
            });

            expect(detail).toBe('');
        });

        it('usa solo la presentación si el FSN está vacío', () => {
            const detail = buildAndesMedicationDetail({
                concepto: { term: 'Enalapril 10 mg', fsn: '' },
                presentacion: '30 comprimidos',
            });

            expect(detail).toBe('30 comprimidos');
        });

        it('no repite la presentación si ya está contenida en el FSN', () => {
            const detail = buildAndesMedicationDetail({
                concepto: { term: 'Enalapril', fsn: 'Enalapril 10 mg tablet' },
                presentacion: '10 mg',
            });

            expect(detail).toBe('Enalapril 10 mg tablet');
        });

        it('devuelve vacío si no hay medicamento', () => {
            expect(buildAndesMedicationDetail(null)).toBe('');
        });
    });
});
