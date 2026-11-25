import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Prescriptions } from '@interfaces/prescriptions';
import AndesPrescriptions from '@interfaces/andesPrescriptions';
import { Certificate } from '@interfaces/certificate';
import { Practice } from '@interfaces/practices';
import { formatTipoInsumo } from '@services/stock.service';
import type { Insumo } from '@services/stock.service';
import { getStatusVariant, getStatusLabel } from '@shared/utils/status.utils';
import { formatDni } from '@utils/patient-format';
import {
    getCertificateStatus,
    getCertificateStatusLabel,
    getCertificateStatusVariant,
    getSupplyStatusLabel,
    getSupplyStatusVariant,
} from '@shared/utils/document-status.util';

export type DocumentItemType = 'receta' | 'certificados' | 'practicas' | 'insumos';
export type DocumentItemData = Prescriptions | AndesPrescriptions | Certificate | Practice | Insumo;

interface DocumentMetaItem {
    value: string;
    date?: Date;
    titlecase?: boolean;
}

@Component({
    selector: 'app-document-item',
    templateUrl: './document-item.component.html',
    styleUrls: ['./document-item.component.sass'],
    standalone: false
})
export class DocumentItemComponent {
    @Input() type: DocumentItemType = 'receta';
    @Input() document!: DocumentItemData;
    @Input() selected = false;

    @Output() select = new EventEmitter<DocumentItemData>();
    @Output() print = new EventEmitter<DocumentItemData>();
    @Output() remove = new EventEmitter<DocumentItemData>();
    @Output() anulate = new EventEmitter<DocumentItemData>();

    getStatusVariant = getStatusVariant;
    getStatusLabel = getStatusLabel;

    private get isAndesPrescription(): boolean {
        return this.type === 'receta' && 'paciente' in (this.document as object) && !('patient' in (this.document as object));
    }

    private get andes(): AndesPrescriptions | null {
        return this.isAndesPrescription ? (this.document as AndesPrescriptions) : null;
    }

    private get local(): Prescriptions | null {
        return (!this.isAndesPrescription && this.type === 'receta') ? (this.document as Prescriptions) : null;
    }

    private get certificate(): Certificate | null {
        return this.type === 'certificados' ? (this.document as Certificate) : null;
    }

    private get practice(): Practice | null {
        return this.type === 'practicas' ? (this.document as Practice) : null;
    }

    private get insumo(): Insumo | null {
        return this.type === 'insumos' ? (this.document as Insumo) : null;
    }

    get icon(): string {
        switch (this.type) {
            case 'certificados': return 'verified';
            case 'practicas': return 'stethoscope';
            case 'insumos': return 'healing';
            default: return 'pill';
        }
    }

    get title(): string {
        const andes = this.andes;
        if (andes) { return andes.medicamento?.concepto?.term || ''; }
        if (this.local) {
            return this.local.supplies?.find((s) => s.supply?.name)?.supply?.name || '';
        }
        if (this.certificate) { return this.certificate.certificate || ''; }
        if (this.practice) { return this.practice.practice || ''; }
        if (this.insumo) {
            return this.insumo.name || this.insumo.nombre || this.insumo.insumo || this.insumo.supply || '';
        }
        return '';
    }

    get medicineType(): 'duplicado' | 'triplicado' | null {
        const andes = this.andes;
        if (andes) {
            const tipo = andes.medicamento?.tipoReceta;
            if (tipo === 'triplicado') { return 'triplicado'; }
            if (tipo === 'duplicado') { return 'duplicado'; }
            return null;
        }

        const supplies = this.local?.supplies;
        if (!supplies) { return null; }
        if (supplies.some((s) => s.triplicate)) { return 'triplicado'; }
        if (supplies.some((s) => s.duplicate)) { return 'duplicado'; }
        return null;
    }

    get medicineTypeVariant(): 'warning' | 'error' | 'neutral' {
        if (this.medicineType === 'triplicado') {
            return this.statusVariant === 'error' ? 'neutral' : 'error';
        }
        return this.statusVariant === 'warning' ? 'neutral' : 'warning';
    }

    get treatmentLabel(): string {
        const months = this.local?.tratamientoProlongado;
        return months ? `Tratamiento ${months} meses` : '';
    }

    get patientFullName(): string {
        const andes = this.andes;
        if (andes) {
            return `${andes.paciente?.apellido || ''}, ${andes.paciente?.nombre || ''}`.replace(/^,\s*/, '');
        }
        if (this.local) {
            return `${this.local.patient?.lastName || ''}, ${this.local.patient?.firstName || ''}`.replace(/^,\s*/, '');
        }
        const doc = (this.certificate || this.practice) as Certificate | Practice | null;
        if (doc) {
            return `${doc.patient?.lastName || ''}, ${doc.patient?.firstName || ''}`.replace(/^,\s*/, '');
        }
        return '';
    }

    get patientDni(): string {
        const andes = this.andes;
        if (andes) { return andes.paciente?.documento || ''; }
        if (this.local) { return this.local.patient?.dni || ''; }
        const doc = (this.certificate || this.practice) as Certificate | Practice | null;
        return doc?.patient?.dni || '';
    }

    get patientDniLabel(): string {
        return this.patientDni ? `DNI ${formatDni(this.patientDni)}` : '';
    }

    get originLabel(): string {
        if (this.type !== 'receta') { return ''; }
        return this.isAndesPrescription ? 'Andes' : 'RecetAR';
    }

    get suppliesCount(): number {
        const andes = this.andes;
        if (andes) { return andes.medicamento?.cantEnvases || 1; }
        return this.local?.supplies?.length || 0;
    }

    get dateLabelPrefix(): string {
        switch (this.type) {
            case 'receta': return 'Receta';
            case 'certificados': return 'Creado';
            case 'insumos': return 'Alta';
            default: return '';
        }
    }

    get practiceDiagnostic(): string {
        return this.practice?.diagnostic || '';
    }

    get insumoTypeLabel(): string {
        const insumo = this.insumo;
        return insumo ? formatTipoInsumo(insumo.tipo || insumo.type) : '';
    }

    get insumoTypeVariant(): 'info' | 'secondary' {
        return this.statusVariant === 'info' ? 'secondary' : 'info';
    }

    get insumoSpecification(): string {
        const insumo = this.insumo;
        return insumo?.specification || insumo?.description || '';
    }

    get insumoCode(): string {
        const insumo = this.insumo;
        if (!insumo) { return ''; }
        const code = insumo.codigo?.[0]?.valor || insumo.code?.[0]?.value || '';
        return code ? `Código ${code}` : '';
    }

    get requiresSpecification(): boolean {
        const insumo = this.insumo;
        return !!(insumo?.requiereEspecificacion || insumo?.requiresSpecification);
    }

    get requiresSpecificationVariant(): 'warning' | 'neutral' {
        return this.statusVariant === 'warning' ? 'neutral' : 'warning';
    }

    get hasActions(): boolean {
        return this.canPrint || this.canAnulate || this.canRemove;
    }

    get hasPatient(): boolean {
        return this.type !== 'insumos';
    }

    get status(): string {
        const andes = this.andes;
        if (andes) { return andes.estadoActual?.tipo || ''; }
        if (this.local) { return this.local.status || ''; }
        if (this.certificate) { return getCertificateStatus(this.certificate); }
        if (this.practice) { return this.practice.status || ''; }
        if (this.insumo) { return this.insumo.estado || this.insumo.status || ''; }
        return '';
    }

    get statusLabel(): string {
        if (this.certificate) { return getCertificateStatusLabel(this.certificate); }
        if (this.insumo) { return getSupplyStatusLabel(this.status); }
        return getStatusLabel(this.status);
    }

    get statusVariant(): string {
        if (this.insumo) { return getSupplyStatusVariant(this.status); }
        if (this.certificate) { return getCertificateStatusVariant(this.certificate); }
        return getStatusVariant(this.status);
    }

    get date(): Date | null {
        const andes = this.andes;
        if (andes) {
            const raw = andes.fechaPrestacion || andes.fechaRegistro;
            return raw ? new Date(raw) : null;
        }
        if (this.local) { return this.local.date ? new Date(this.local.date) : null; }
        if (this.certificate) { return this.certificate.createdAt ? new Date(this.certificate.createdAt) : null; }
        if (this.practice) { return this.practice.date ? new Date(this.practice.date) : null; }
        if (this.insumo) { return this.insumo.createdAt ? new Date(this.insumo.createdAt) : null; }
        return null;
    }

    get metaItems(): DocumentMetaItem[] {
        const items: DocumentMetaItem[] = [];

        if (this.type === 'insumos') {
            if (this.insumoCode) { items.push({ value: this.insumoCode }); }
            if (this.insumoSpecification) { items.push({ value: this.insumoSpecification }); }
            if (this.date) { items.push({ value: this.dateLabelPrefix, date: this.date }); }
            return items;
        }

        if (this.hasPatient) {
            if (this.patientFullName) {
                items.push({ value: this.patientFullName, titlecase: true });
            }
            if (this.patientDniLabel) {
                items.push({ value: this.patientDniLabel });
            }
        }

        if (this.date) {
            items.push({ value: this.dateLabelPrefix, date: this.date });
        }

        if (this.type === 'receta') {
            if (this.suppliesCount > 1) {
                items.push({ value: `${this.suppliesCount} productos` });
            }
            if (this.originLabel) {
                items.push({ value: this.originLabel });
            }
        }

        if (this.type === 'practicas' && this.practiceDiagnostic) {
            items.push({ value: this.practiceDiagnostic, titlecase: true });
        }

        return items;
    }

    get canPrint(): boolean {
        return this.type === 'receta' || this.type === 'certificados' || this.type === 'practicas';
    }

    get canRemove(): boolean {
        return this.type === 'receta' || this.type === 'practicas';
    }

    get canAnulate(): boolean {
        return this.type === 'certificados' && !this.certificate?.anulateDate;
    }

    trackByMeta(index: number, item: DocumentMetaItem): string {
        return `${index}-${item.value}-${item.date ? item.date.getTime() : ''}`;
    }

    onSelect(): void {
        this.select.emit(this.document);
    }

    onPrint(): void {
        this.print.emit(this.document);
    }

    onRemove(): void {
        this.remove.emit(this.document);
    }

    onAnulate(): void {
        this.anulate.emit(this.document);
    }
}
