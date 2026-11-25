import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Prescriptions } from '@interfaces/prescriptions';
import { getStatusLabel, getStatusVariant } from '@shared/utils/status.utils';
import { buildLocalMedicationDetail } from '@shared/utils/medication-detail.util';

@Component({
    selector: 'app-prescription-detail-panel',
    standalone: false,
    templateUrl: './prescription-detail-panel.component.html',
    styleUrls: ['./prescription-detail-panel.component.sass']
})
export class PrescriptionDetailPanelComponent {

    @Input() prescription: Prescriptions | null = null;
    @Output() close = new EventEmitter<void>();

    getStatusVariant = getStatusVariant;
    getStatusLabel = getStatusLabel;

    get headerTitle(): string {
        return this.supplies?.[0]?.supply?.name || 'Receta';
    }

    getSupplyDetail(item: Prescriptions['supplies'][number]): string {
        return buildLocalMedicationDetail(item?.supply);
    }

    get prescriptionDate(): Date | null {
        const raw = this.prescription?.date;
        if (!raw) { return null; }
        const date = raw instanceof Date ? raw : new Date(raw as unknown as string);
        return isNaN(date.getTime()) ? null : date;
    }

    get medicineType(): 'duplicado' | 'triplicado' | null {
        const supplies = this.prescription?.supplies;
        if (!supplies) { return null; }
        if (supplies.some((s) => s.triplicate)) { return 'triplicado'; }
        if (supplies.some((s) => s.duplicate)) { return 'duplicado'; }
        return null;
    }

    get patientName(): string {
        const patient = this.prescription?.patient;
        if (!patient) { return ''; }
        return `${patient.lastName || ''}, ${patient.firstName || ''}`.replace(/^,\s*/, '');
    }

    get patientDni(): string {
        return this.prescription?.patient?.dni || '';
    }

    get patientSex(): string {
        return this.prescription?.patient?.sex || '';
    }

    get patientObraSocial(): string {
        const first = this.prescription?.supplies?.[0];
        return first?.obraSocial?.nombre || this.prescription?.patient?.obraSocial?.nombre || '';
    }

    get patientAfiliado(): string {
        const first = this.prescription?.supplies?.[0];
        return first?.obraSocial?.numeroAfiliado || this.prescription?.patient?.obraSocial?.numeroAfiliado || '';
    }

    get professionalName(): string {
        return this.prescription?.professional?.businessName || '';
    }

    get professionalEnrollment(): string {
        return this.prescription?.professional?.enrollment || '';
    }

    get organization(): string {
        return this.prescription?.organizacion?.nombre || '';
    }

    get diagnostic(): string {
        return this.prescription?.diagnostic || this.prescription?.supplies?.[0]?.diagnostic || '';
    }

    get observation(): string {
        return this.prescription?.observation || '';
    }

    get supplies(): Prescriptions['supplies'] {
        return this.prescription?.supplies || [];
    }

    get isDispensed(): boolean {
        return (this.prescription?.status || '').toLowerCase() === 'dispensada';
    }

    get dispensedAt(): Date | undefined {
        return this.prescription?.dispensedAt;
    }

    get dispensedByName(): string {
        return this.prescription?.dispensedBy?.businessName || '';
    }

    getDispenserCuil(): string {
        return this.prescription?.dispensedBy?.cuil || '';
    }
}
