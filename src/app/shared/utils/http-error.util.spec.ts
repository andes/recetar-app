import { HttpErrorResponse } from '@angular/common/http';
import { getHttpErrorCode, getHttpErrorDescription, normalizeHttpError } from './http-error.util';

describe('http-error.util', () => {
    it('extrae code y description del formato ApiResponse', () => {
        const error = new HttpErrorResponse({
            status: 401,
            error: {
                status: 'error',
                error: {
                    code: 'AUTH_PASSWORD_EXPIRED',
                    message: 'Su contraseña ha vencido',
                    description: 'Para continuar, generá una nueva contraseña.',
                },
            },
        });

        const normalized = normalizeHttpError(error);

        expect(normalized.code).toBe('AUTH_PASSWORD_EXPIRED');
        expect(normalized.message).toBe('Su contraseña ha vencido');
        expect(normalized.description).toBe('Para continuar, generá una nueva contraseña.');
    });

    it('extrae code y description de un error ya normalizado', () => {
        const normalized = normalizeHttpError({
            status: 401,
            code: 'AUTH_PASSWORD_EXPIRED',
            message: 'Su contraseña ha vencido',
            description: 'Para continuar.',
            details: [],
        });

        expect(normalized.code).toBe('AUTH_PASSWORD_EXPIRED');
        expect(normalized.description).toBe('Para continuar.');
    });

    it('soporta el formato plano con mensaje y sin code', () => {
        const normalized = normalizeHttpError({
            status: 422,
            mensaje: 'Revisá los datos',
            details: [{ field: 'email', message: 'Email inválido' }],
        });

        expect(normalized.code).toBeNull();
        expect(normalized.message).toBe('Revisá los datos');
        expect(normalized.details.length).toBe(1);
    });

    it('expone helpers de code y description', () => {
        const error = new HttpErrorResponse({
            status: 401,
            error: {
                status: 'error',
                error: {
                    code: 'AUTH_PASSWORD_EXPIRED',
                    message: 'Su contraseña ha vencido',
                    description: 'Para continuar.',
                },
            },
        });

        expect(getHttpErrorCode(error)).toBe('AUTH_PASSWORD_EXPIRED');
        expect(getHttpErrorDescription(error)).toBe('Para continuar.');
    });
});
