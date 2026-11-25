import { HttpErrorResponse } from '@angular/common/http';
import { NormalizedHttpError, normalizeHttpError } from './http-error.util';

export type ErrorAlertVariant = 'error' | 'warning';

export interface ErrorAction {
    label: string;
    route: string;
}

export interface ErrorPresentation {
    title: string;
    description: string | null;
    variant: ErrorAlertVariant;
    action: ErrorAction | null;
}

type ErrorPresentationInput = Pick<NormalizedHttpError, 'status' | 'code' | 'message' | 'description'>;

/**
 * Overrides de UI por código. La API ya manda una descripción genérica; acá
 * solo definimos textos que dependen de la pantalla o acciones concretas.
 */
const ERROR_OVERRIDES: Record<string, Partial<ErrorPresentation>> = {
    AUTH_PASSWORD_EXPIRED: {
        variant: 'warning',
        description: 'Presioná el botón Restablecer para generar una nueva contraseña.',
        action: { label: 'Restablecer', route: '/auth/forgot-password' },
    },
    AUTH_INVALID_CREDENTIALS: {
        description: 'Verificá tu usuario y contraseña e intentá nuevamente.',
    },
    AUTH_UNAUTHORIZED: {
        description: 'Volvé a iniciar sesión para continuar.',
    },
    AUTH_INVALID_TOKEN: {
        description: 'Volvé a iniciar sesión o solicitá un nuevo enlace.',
    },
    AUTH_TOKEN_EXPIRED: {
        description: 'Tu sesión venció. Volvé a iniciar sesión.',
    },
    AUTH_USER_INACTIVE: {
        description: 'Contactá al administrador para reactivar tu cuenta.',
    },
    AUTH_INVALID_CAPTCHA: {
        description: 'Volvé a completar la verificación.',
    },
    AUTH_SAME_PASSWORD: {
        description: 'Elegí una contraseña que no hayas usado antes.',
    },
    SECURITY_INVALID_PASSWORD: {
        description: 'Revisá la contraseña actual e intentá nuevamente.',
    },
    PRAXYS_PUBLICATION_ERROR: {
        title: 'No se pudo publicar la receta',
        description: 'El servicio de recetas electrónicas no está disponible. Intentá nuevamente en unos minutos.',
    },
};

// Códigos 5xx cuyo mensaje sí es un texto controlado y traducido por la API.
const TRUSTED_SERVER_MESSAGE_CODES = new Set([
    'ANDES_UNAVAILABLE',
    'ANDES_UNAUTHORIZED',
    'BAD_GATEWAY',
    'INTERNAL_DB_CONNECTION',
]);

// Patrones de errores técnicos (Mongo, excepciones, red) que nunca deben llegar como título.
const TECHNICAL_MESSAGE_PATTERN = /(\bE11000\b|Mongo|Mongoose|findAndModify|findOneAndUpdate|dup key|duplicate key|Plan executor|caused by|TypeError|ReferenceError|SyntaxError|Cannot read propert|is not a function|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|socket hang up|stack trace)/i;

function hasSafeApiMessage(error: ErrorPresentationInput): boolean {
    const message = (error.message || '').trim();
    if (!message || message === 'Server Error') {
        return false;
    }
    if (error.code === 'INTERNAL_ERROR') {
        return false;
    }
    if (error.status >= 500 && !(error.code && TRUSTED_SERVER_MESSAGE_CODES.has(error.code))) {
        return false;
    }
    return !TECHNICAL_MESSAGE_PATTERN.test(message);
}

const STATUS_TITLES: Record<number, string> = {
    0: 'No pudimos conectarnos con el servidor',
};

const STATUS_DESCRIPTIONS: Record<number, string> = {
    0: 'Revisá tu conexión e intentá nuevamente.',
    400: 'Revisá los datos ingresados e intentá nuevamente.',
    401: 'Volvé a iniciar sesión para continuar.',
    403: 'No tenés permisos para realizar esta acción.',
    404: 'No encontramos la información solicitada.',
    409: 'La operación no se puede completar en el estado actual.',
    422: 'Revisá los datos marcados e intentá nuevamente.',
    429: 'Esperá unos minutos e intentá nuevamente.',
    500: 'Intentá nuevamente en unos minutos.',
    502: 'El servicio externo no está disponible. Intentá nuevamente en unos minutos.',
    503: 'El servicio no está disponible. Intentá nuevamente en unos minutos.',
    504: 'El servicio tardó demasiado en responder. Intentá nuevamente.',
};

function fallbackTitle(status: number): string {
    if (STATUS_TITLES[status]) {
        return STATUS_TITLES[status];
    }
    if (status >= 500) {
        return 'Ocurrió un error inesperado';
    }
    return 'No pudimos completar la operación';
}

function fallbackDescription(status: number): string | null {
    return STATUS_DESCRIPTIONS[status]
        ?? (status >= 500 ? STATUS_DESCRIPTIONS[500] : null);
}

export function resolveErrorPresentation(error: ErrorPresentationInput): ErrorPresentation {
    const override = error.code ? ERROR_OVERRIDES[error.code] : undefined;
    const fallback = fallbackTitle(error.status);
    const title = override?.title ?? (hasSafeApiMessage(error) ? error.message.trim() : fallback);
    const apiDescription = (error.description || '').trim() || null;
    const description = override?.description ?? apiDescription ?? fallbackDescription(error.status);

    return {
        title,
        description,
        variant: override?.variant ?? 'error',
        action: override?.action ?? null,
    };
}

/**
 * Texto único y seguro para alerts inline o notificaciones que no muestran
 * título + descripción por separado. Si la API mandó un mensaje técnico o no
 * controlado, usa el título y la descripción amigables en su lugar.
 */
export function getUserFacingErrorMessage(
    err: HttpErrorResponse | unknown,
    fallback = 'No pudimos completar la operación',
): string {
    const normalized = normalizeHttpError(err);
    const presentation = resolveErrorPresentation(normalized);

    if (!hasSafeApiMessage(normalized)) {
        const { title, description } = presentation;
        if (description && description.startsWith(title)) {
            return description;
        }
        return [title, description].filter((value): value is string => !!value).join('. ') || fallback;
    }

    return presentation.title || fallback;
}
