import { resolveErrorPresentation } from './error-presentation.util';

describe('error-presentation.util', () => {
    it('usa el override de contraseña vencida con variante warning y acción', () => {
        const presentation = resolveErrorPresentation({
            status: 401,
            code: 'AUTH_PASSWORD_EXPIRED',
            message: 'Su contraseña ha vencido',
            description: 'Descripción de la API',
        });

        expect(presentation.title).toBe('Su contraseña ha vencido');
        expect(presentation.variant).toBe('warning');
        expect(presentation.action).toEqual({ label: 'Restablecer', route: '/auth/forgot-password' });
        expect(presentation.description).toContain('Restablecer');
    });

    it('usa la descripción de la API cuando el código no tiene override', () => {
        const presentation = resolveErrorPresentation({
            status: 409,
            code: 'PRESCRIPTION_ALREADY_DISPENSED',
            message: 'La receta ya fue dispensada',
            description: 'Actualizá el listado para ver el estado actual.',
        });

        expect(presentation.variant).toBe('error');
        expect(presentation.action).toBeNull();
        expect(presentation.description).toBe('Actualizá el listado para ver el estado actual.');
    });

    it('cae al fallback por status cuando no hay descripción', () => {
        const presentation = resolveErrorPresentation({
            status: 0,
            code: null,
            message: 'Server Error',
            description: null,
        });

        expect(presentation.title).toBe('No pudimos conectarnos con el servidor');
        expect(presentation.description).toContain('conexión');
    });

    it('usa un título genérico para errores 5xx sin mensaje', () => {
        const presentation = resolveErrorPresentation({
            status: 500,
            code: null,
            message: 'Server Error',
            description: null,
        });

        expect(presentation.title).toBe('Ocurrió un error inesperado');
        expect(presentation.description).toContain('minutos');
    });
});
