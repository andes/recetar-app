import { resolveErrorPresentation, getUserFacingErrorMessage } from './error-presentation.util';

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

    it('oculta mensajes técnicos de error interno', () => {
        const presentation = resolveErrorPresentation({
            status: 500,
            code: 'INTERNAL_ERROR',
            message: 'Plan executor error during findAndModify :: caused by :: E11000 duplicate key error collection: recetar.professionals',
            description: 'Ocurrió un error inesperado. Intentá nuevamente en unos minutos.',
        });

        expect(presentation.title).toBe('Ocurrió un error inesperado');
        expect(presentation.title).not.toContain('E11000');
        expect(presentation.description).toBe('Ocurrió un error inesperado. Intentá nuevamente en unos minutos.');
    });

    it('oculta mensajes técnicos de 5xx aunque no tengan código', () => {
        const presentation = resolveErrorPresentation({
            status: 503,
            code: null,
            message: 'MongoServerError: connect ECONNREFUSED 127.0.0.1:27017',
            description: null,
        });

        expect(presentation.title).toBe('Ocurrió un error inesperado');
        expect(presentation.description).toContain('servicio no está disponible');
    });

    it('usa el override de publicación de Praxys aunque la API mande el detalle crudo', () => {
        const presentation = resolveErrorPresentation({
            status: 502,
            code: 'PRAXYS_PUBLICATION_ERROR',
            message: 'No se pudo publicar la receta: timeout',
            description: null,
        });

        expect(presentation.title).toBe('No se pudo publicar la receta');
        expect(presentation.description).toContain('recetas electrónicas');
    });

    it('getUserFacingErrorMessage devuelve la descripción amigable cuando el mensaje es técnico', () => {
        const message = getUserFacingErrorMessage({
            status: 500,
            code: 'INTERNAL_ERROR',
            message: 'E11000 duplicate key error collection: recetar.professionals index: enrollment_1',
            description: 'Ocurrió un error inesperado. Intentá nuevamente en unos minutos.',
        });

        expect(message).toBe('Ocurrió un error inesperado. Intentá nuevamente en unos minutos.');
    });

    it('getUserFacingErrorMessage mantiene el mensaje de negocio controlado', () => {
        const message = getUserFacingErrorMessage({
            status: 422,
            code: 'PRAXYS_NOT_ELIGIBLE',
            message: 'Paciente sin fecha de nacimiento',
            description: null,
        });

        expect(message).toBe('Paciente sin fecha de nacimiento');
    });

    it('getUserFacingErrorMessage corrige el Server Error de red', () => {
        const message = getUserFacingErrorMessage({
            status: 0,
            code: null,
            message: 'Server Error',
            description: null,
        });

        expect(message).toBe('No pudimos conectarnos con el servidor. Revisá tu conexión e intentá nuevamente.');
    });
});
