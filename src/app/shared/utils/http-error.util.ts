import { HttpErrorResponse } from '@angular/common/http';

export interface ValidationDetail {
    field: string;
    message: string;
}

export interface NormalizedHttpError {
    status: number;
    code: string | null;
    message: string;
    description: string | null;
    details: ValidationDetail[];
    raw: unknown;
}

function asRecord(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null
        ? value as Record<string, unknown>
        : null;
}

function readString(record: Record<string, unknown> | null, key: string): string | null {
    if (!record) {
        return null;
    }

    const value = record[key];
    return typeof value === 'string' ? value : null;
}

function readNumber(record: Record<string, unknown> | null, key: string): number | null {
    if (!record) {
        return null;
    }

    const value = record[key];
    return typeof value === 'number' ? value : null;
}

function readRecord(record: Record<string, unknown> | null, key: string): Record<string, unknown> | null {
    if (!record) {
        return null;
    }

    const value = record[key];
    return typeof value === 'object' && value !== null
        ? value as Record<string, unknown>
        : null;
}

function readErrorMessage(record: Record<string, unknown> | null): string | null {
    if (!record) {
        return null;
    }

    const mensaje = readString(record, 'mensaje');
    if (mensaje) {
        return mensaje;
    }

    const message = readString(record, 'message');
    if (message) {
        return message;
    }

    return null;
}

function readDetails(record: Record<string, unknown> | null): ValidationDetail[] {
    if (!record) {
        return [];
    }

    const details = record['details'];
    if (!Array.isArray(details)) {
        return [];
    }

    return details
        .map((item): ValidationDetail | null => {
            const itemRecord = asRecord(item);
            const field = readString(itemRecord, 'field');
            if (!field) {
                return null;
            }
            return { field, message: readString(itemRecord, 'message') || '' };
        })
        .filter((detail): detail is ValidationDetail => detail !== null);
}

function readErrorCode(record: Record<string, unknown> | null): string | null {
    return readString(record, 'code')
        ?? readString(readRecord(record, 'error'), 'code');
}

function readErrorDescription(record: Record<string, unknown> | null): string | null {
    return readString(record, 'description')
        ?? readString(readRecord(record, 'error'), 'description');
}

export function normalizeHttpError(err: HttpErrorResponse | unknown): NormalizedHttpError {
    if (!(err instanceof HttpErrorResponse)) {
        const errRecord = asRecord(err);
        const status = readNumber(errRecord, 'status') || 0;
        const message = typeof err === 'string'
            ? err
            : (readErrorMessage(errRecord) || 'Server Error');

        return {
            status,
            code: readErrorCode(errRecord),
            message,
            description: readErrorDescription(errRecord),
            details: readDetails(errRecord),
            raw: err
        };
    }

    let errorMessage = 'Server Error';
    let details: ValidationDetail[] = [];
    const errorDataRecord = asRecord(err.error);
    const topLevelMessage = readErrorMessage(errorDataRecord);

    if (topLevelMessage) {
        errorMessage = topLevelMessage;
        details = readDetails(errorDataRecord);
    } else {
        // Formato ApiResponse.error: { status: 'error', error: { code, message, details } }
        const nestedErrorRecord = readRecord(errorDataRecord, 'error');
        const nestedMessage = readErrorMessage(nestedErrorRecord);
        if (nestedMessage) {
            errorMessage = nestedMessage;
        } else if (typeof err.error === 'string') {
            errorMessage = err.error;
        }

        details = readDetails(nestedErrorRecord);
        if (!details.length) {
            details = readDetails(errorDataRecord);
        }
    }

    return {
        status: err.status,
        code: readErrorCode(errorDataRecord),
        message: errorMessage,
        description: readErrorDescription(errorDataRecord),
        details,
        raw: err.error
    };
}

export function getHttpErrorMessage(err: HttpErrorResponse | unknown, fallback = 'Server Error'): string {
    const normalizedError = normalizeHttpError(err);
    return normalizedError.message || fallback;
}

export function getHttpErrorCode(err: HttpErrorResponse | unknown): string | null {
    return normalizeHttpError(err).code;
}

export function getHttpErrorDescription(err: HttpErrorResponse | unknown): string | null {
    return normalizeHttpError(err).description;
}

export function getValidationDetails(err: HttpErrorResponse | unknown): ValidationDetail[] {
    return normalizeHttpError(err).details;
}
