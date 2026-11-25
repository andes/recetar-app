import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Prescriptions } from '@interfaces/prescriptions';
import AndesPrescriptions from '@interfaces/andesPrescriptions';
import { Certificate } from '@interfaces/certificate';
import { Practice } from '@interfaces/practices';
import { formatTipoInsumo } from '@services/stock.service';
import type { Insumo } from '@services/stock.service';
import type { DetailKickerVariant } from '@shared/ui/detail-panel.component';
import { getStatusVariant, getStatusLabel } from '@shared/utils/status.utils';
import { needsPublicationWarning, PUBLICATION_WARNING } from '@shared/utils/publication.util';
import { buildAndesMedicationDetail, buildLocalMedicationDetail } from '@shared/utils/medication-detail.util';
import {
    getCertificateStatus,
    getCertificateStatusLabel,
    getCertificateStatusVariant,
} from '@shared/utils/document-status.util';
import type { DocumentItemType, DocumentItemData } from '../document-item/document-item.component';

@Component({
    selector: 'app-document-detail-panel',
    templateUrl: './document-detail-panel.component.html',
    styleUrls: ['./document-detail-panel.component.sass'],
    standalone: false
})
export class DocumentDetailPanelComponent {
    @Input() type: DocumentItemType = 'receta';
    @Input() document: DocumentItemData | null = null;
    @Output() close = new EventEmitter<void>();

    getStatusVariant = getStatusVariant;
    getStatusLabel = getStatusLabel;

    private get isAndesPrescription(): boolean {
        return this.type === 'receta' && !!this.document
            && 'paciente' in (this.document as object)
            && !('patient' in (this.document as object));
    }

    get andes(): AndesPrescriptions | null {
        return this.isAndesPrescription ? (this.document as AndesPrescriptions) : null;
    }

    get local(): Prescriptions | null {
        return (!this.isAndesPrescription && this.type === 'receta') ? (this.document as Prescriptions) : null;
    }

    get certificate(): Certificate | null {
        return this.type === 'certificados' ? (this.document as Certificate) : null;
    }

    get practice(): Practice | null {
        return this.type === 'practicas' ? (this.document as Practice) : null;
    }

    get insumo(): Insumo | null {
        return this.type === 'insumos' ? (this.document as Insumo) : null;
    }

    get kicker(): string {
        switch (this.type) {
            case 'certificados': return 'Certificado';
            case 'practicas': return 'Práctica';
            case 'insumos': return 'Insumo';
            default: return 'Receta';
        }
    }

    get kickerVariant(): DetailKickerVariant {
        switch (this.type) {
            case 'certificados': return 'success';
            case 'practicas': return 'warning';
            case 'insumos': return 'info';
            default: return 'default';
        }
    }

    get headerTitle(): string {
        return this.medicationName || this.kicker;
    }

    get insumoTypeLabel(): string {
        const insumo = this.insumo;
        return insumo ? formatTipoInsumo(insumo.tipo || insumo.type) : '';
    }

    get insumoSpecification(): string {
        const insumo = this.insumo;
        return insumo?.specification || insumo?.description || '';
    }

    get insumoCode(): string {
        const insumo = this.insumo;
        if (!insumo) { return ''; }
        return insumo.codigo?.[0]?.valor || insumo.code?.[0]?.value || '';
    }

    get requiresSpecification(): boolean {
        const insumo = this.insumo;
        return !!(insumo?.requiereEspecificacion || insumo?.requiresSpecification);
    }

    get certificateValidityLabel(): string {
        const days = this.certificate?.cantDias;
        if (!days) { return ''; }
        return `Vigencia ${days} ${days === 1 ? 'día' : 'días'}`;
    }

    get detailDateLabel(): string {
        switch (this.type) {
            case 'certificados': return 'Fecha de emisión';
            case 'insumos': return 'Fecha de alta';
            default: return 'Fecha';
        }
    }

    get code(): string {
        const andes = this.andes;
        if (andes) { return andes.idAndes || andes._id || ''; }
        if (this.local) { return this.local.prescriptionId || this.local._id || ''; }
        if (this.certificate) { return this.certificate._id || ''; }
        if (this.practice) { return this.practice._id || ''; }
        return '';
    }

    get medicationName(): string {
        const andes = this.andes;
        if (andes) { return andes.medicamento?.concepto?.term || ''; }
        if (this.local) { return this.local.supplies?.[0]?.supply?.name || ''; }
        if (this.certificate) { return this.certificate.certificate || ''; }
        if (this.practice) { return this.practice.practice || ''; }
        if (this.insumo) {
            return this.insumo.name || this.insumo.nombre || this.insumo.insumo || this.insumo.supply || '';
        }
        return '';
    }

    get medicationDetail(): string {
        const localSupply = this.local?.supplies?.[0]?.supply;
        if (localSupply) { return buildLocalMedicationDetail(localSupply); }
        if (this.andes) { return buildAndesMedicationDetail(this.andes.medicamento); }
        return '';
    }

    get medicineType(): 'duplicado' | 'triplicado' | null {
        const supplies = this.local?.supplies;
        if (!supplies) { return null; }
        if (supplies.some((s) => s.triplicate)) { return 'triplicado'; }
        if (supplies.some((s) => s.duplicate)) { return 'duplicado'; }
        return null;
    }

    get treatmentMonths(): number | null {
        return this.local?.tratamientoProlongado || null;
    }

    get publicationWarning(): string {
        return this.local && needsPublicationWarning(this.local.estadoPublicacion)
            ? PUBLICATION_WARNING
            : '';
    }

    get patientName(): string {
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

    get patientSex(): string {
        const andes = this.andes;
        if (andes) { return andes.paciente?.sexo || ''; }
        if (this.local) { return this.local.patient?.sex || ''; }
        const doc = (this.certificate || this.practice) as Certificate | Practice | null;
        return (doc?.patient as { sex?: string } | undefined)?.sex || '';
    }

    get patientObraSocial(): string {
        const andes = this.andes;
        if (andes) { return andes.paciente?.obraSocial?.nombre || ''; }
        if (this.local) { return this.local.patient?.obraSocial?.nombre || ''; }
        const doc = (this.certificate || this.practice) as Certificate | Practice | null;
        return doc?.patient?.obraSocial?.nombre || '';
    }

    get patientAfiliado(): string {
        const andes = this.andes;
        if (andes) { return andes.paciente?.obraSocial?.numeroAfiliado || ''; }
        if (this.local) { return this.local.patient?.obraSocial?.numeroAfiliado || ''; }
        const doc = (this.certificate || this.practice) as Certificate | Practice | null;
        return doc?.patient?.obraSocial?.numeroAfiliado || '';
    }

    get professionalName(): string {
        const andes = this.andes;
        if (andes) {
            const prof = andes.profesional as unknown as { nombre?: string } | undefined;
            return prof?.nombre || '';
        }
        if (this.local) { return this.local.professional?.businessName || ''; }
        const doc = (this.certificate || this.practice) as Certificate | Practice | null;
        return doc?.professional?.businessName || '';
    }

    get professionalEnrollment(): string {
        const andes = this.andes;
        if (andes) {
            const prof = andes.profesional as unknown as { matricula?: string | number } | undefined;
            const matricula = prof?.matricula;
            return matricula != null && matricula !== '' ? String(matricula) : '';
        }
        const localProf = this.local?.professional
            ?? (this.certificate || this.practice)?.professional;
        if (!localProf) { return ''; }
        if (localProf.enrollment) { return localProf.enrollment; }
        const grado = localProf.profesionGrado;
        return grado?.length ? String(grado[0].numeroMatricula || '') : '';
    }

    get organization(): string {
        const andes = this.andes;
        if (andes) { return andes.organizacion?.nombre || ''; }
        if (this.local) { return this.local.organizacion?.nombre || ''; }
        return '';
    }

    get diagnosis(): string {
        const andes = this.andes;
        if (andes) { return andes.diagnostico?.descripcion || andes.diagnostico?.term || ''; }
        if (this.local) { return this.local.diagnostic || this.local.supplies?.[0]?.diagnostic || ''; }
        if (this.practice) { return this.practice.diagnostic || ''; }
        return '';
    }

    get indications(): string {
        const andes = this.andes;
        if (andes) { return andes.medicamento?.dosisDiaria?.notaMedica || ''; }
        if (this.local) { return this.local.supplies?.[0]?.indication || ''; }
        if (this.practice) { return this.practice.indications || ''; }
        return '';
    }

    get quantity(): number {
        const andes = this.andes;
        if (andes) { return andes.medicamento?.cantidad || 1; }
        if (this.local) { return this.local.supplies?.reduce((sum, s) => sum + (s.quantity || 1), 0) || 1; }
        return 0;
    }

    get units(): string {
        const andes = this.andes;
        if (andes) { return String(andes.medicamento?.unidades || ''); }
        const first = this.local?.supplies?.[0];
        if (!first) { return ''; }
        if (first.quantityPresentation) {
            const perPackage = Number(first.quantityPresentation);
            if (!isNaN(perPackage)) { return String((first.quantity || 1) * perPackage); }
        }
        return String(first.quantity || 1);
    }

    get certificateStartDate(): Date | null {
        return this.certificate?.startDate ? new Date(this.certificate.startDate) : null;
    }

    get certificateEndDate(): Date | null {
        return this.certificate?.endDate ? new Date(this.certificate.endDate) : null;
    }

    get certificateEmissionDate(): Date | null {
        return this.certificate?.createdAt ? new Date(this.certificate.createdAt) : null;
    }

    get certificateAnulated(): boolean {
        return !!this.certificate?.anulateDate;
    }

    get certificateAnulateLabel(): string {
        const cert = this.certificate;
        if (!cert) { return ''; }
        const parts: string[] = [];
        if (cert.anulateDate) { parts.push('Anulado el ' + new Date(cert.anulateDate).toLocaleDateString('es-AR')); }
        if (cert.anulateReason) { parts.push(cert.anulateReason); }
        return parts.join(' · ') || 'Anulado';
    }

    get documentDate(): Date | null {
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

    get status(): string {
        const andes = this.andes;
        if (andes) { return andes.estadoActual?.tipo || ''; }
        if (this.local) { return this.local.status || ''; }
        if (this.certificate) { return getCertificateStatus(this.certificate); }
        if (this.practice) { return this.practice.status || ''; }
        return '';
    }

    get statusLabel(): string {
        if (this.certificate) { return getCertificateStatusLabel(this.certificate); }
        return getStatusLabel(this.status);
    }

    get statusVariant(): string {
        if (this.certificate) { return getCertificateStatusVariant(this.certificate); }
        return getStatusVariant(this.status);
    }
}
