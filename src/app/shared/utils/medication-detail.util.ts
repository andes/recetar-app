function toRecord(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === 'object' ? value as Record<string, unknown> : null;
}

function normalize(value: string): string {
    return value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function sameText(a: string, b: string): boolean {
    return normalize(a) === normalize(b);
}

function includesText(haystack: string, needle: string): boolean {
    return normalize(haystack).includes(normalize(needle));
}

/**
 * Devuelve el texto recortado solo si aporta información real.
 * Descarta vacíos, guiones y valores puramente numéricos (ej. "1", "20").
 */
function cleanText(value: unknown): string {
    if (value === null || value === undefined) { return ''; }
    if (typeof value !== 'string' && typeof value !== 'number') { return ''; }
    const text = String(value).replace(/\s+/g, ' ').trim();
    if (!text) { return ''; }
    if (/^[\d\s.,]+$/.test(text)) { return ''; }
    if (/^[-–—]+$/.test(text)) { return ''; }
    return text;
}

function firstText(...values: unknown[]): string {
    for (const value of values) {
        const text = cleanText(value);
        if (text) { return text; }
    }
    return '';
}

function uniqueParts(parts: string[]): string[] {
    const result: string[] = [];
    for (const part of parts) {
        if (!part) { continue; }
        if (result.some((existing) => sameText(existing, part))) { continue; }
        result.push(part);
    }
    return result;
}

/**
 * Detalle de presentación para una receta local (RecetAR):
 * droga + potencia · acción · presentación.
 * Ignora quantityPresentation (es la cantidad de unidades por envase, no texto).
 */
export function buildLocalMedicationDetail(supply: unknown): string {
    const data = toRecord(supply);
    if (!data) { return ''; }

    if (String(data['type'] || '').toLowerCase() === 'magistral') {
        return 'Medicamento magistral';
    }

    const active = firstText(data['activePrinciple'], data['droga_descrip']);
    const power = firstText(data['power'], data['potencia']);
    const action = firstText(data['actionDesc'], data['accion_descrip']);
    const presentation = firstText(data['firstPresentation'], data['presentacion']);

    const powerPart = power && !(active && includesText(active, power)) ? power : '';
    const drug = [active, powerPart].filter(Boolean).join(' ');

    return uniqueParts([drug, action, presentation]).join(' · ');
}

/**
 * Detalle para una receta de Andes: FSN (si aporta respecto del título) · presentación.
 */
export function buildAndesMedicationDetail(medicamento: unknown): string {
    const med = toRecord(medicamento);
    if (!med) { return ''; }
    const concepto = toRecord(med['concepto']);
    const term = cleanText(concepto?.['term']);
    const fsn = cleanText(concepto?.['fsn']);
    const presentation = cleanText(med['presentacion']);

    const parts: string[] = [];
    if (fsn && !sameText(fsn, term)) {
        parts.push(fsn);
    }
    if (
        presentation
        && !sameText(presentation, term)
        && !parts.some((part) => sameText(part, presentation) || includesText(part, presentation))
    ) {
        parts.push(presentation);
    }

    return uniqueParts(parts).join(' · ');
}
