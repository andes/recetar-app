import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Prescriptions } from '@interfaces/prescriptions';
import { getStatusVariant } from '@shared/utils/status.utils';
import { formatDni } from '@utils/patient-format';

interface PrescriptionMetaItem {
    value: string;
    date?: Date;
    titlecase?: boolean;
}

@Component({
    selector: 'app-prescription-item',
    standalone: false,
    templateUrl: './prescription-item.component.html',
    styleUrls: ['./prescription-item.component.sass']
})
export class PrescriptionItemComponent {

    @Input() prescription!: Prescriptions;
    @Input() selected = false;

    @Output() select = new EventEmitter<Prescriptions>();
    @Output() print = new EventEmitter<Prescriptions>();

    get patientName(): string {
        const patient = this.prescription?.patient;
        if (!patient) { return ''; }
        return `${patient.lastName || ''}, ${patient.firstName || ''}`.replace(/^,\s*/, '');
    }

    get suppliesCount(): number {
        return this.prescription?.supplies?.length || 0;
    }

    get firstSupplyName(): string {
        return this.prescription?.supplies?.[0]?.supply?.name || '';
    }

    get title(): string {
        return this.firstSupplyName || 'Medicamento';
    }

    get patientDniLabel(): string {
        const dni = this.prescription?.patient?.dni;
        return dni ? `DNI ${formatDni(dni)}` : '';
    }

    get statusVariant(): string {
        return getStatusVariant(this.prescription?.status);
    }

    get medicineType(): 'duplicado' | 'triplicado' | null {
        const supplies = this.prescription?.supplies;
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

    get suppliesLabel(): string {
        return `${this.suppliesCount} ${this.suppliesCount === 1 ? 'producto' : 'productos'}`;
    }

    get suppliesVariant(): 'neutral' | 'info' {
        return this.medicineType && this.medicineTypeVariant === 'neutral' ? 'info' : 'neutral';
    }

    get metaItems(): PrescriptionMetaItem[] {
        const items: PrescriptionMetaItem[] = [];

        if (this.prescription?.date) {
            items.push({ value: '', date: new Date(this.prescription.date) });
        }
        if (this.patientName) {
            items.push({ value: this.patientName, titlecase: true });
        }
        if (this.patientDniLabel) {
            items.push({ value: this.patientDniLabel });
        }

        return items;
    }

    trackByMeta(index: number, item: PrescriptionMetaItem): string {
        return `${index}-${item.value}-${item.date ? item.date.getTime() : ''}`;
    }

    get canPrint(): boolean {
        return this.prescription?.status === 'Dispensada';
    }

    onSelect(): void {
        this.select.emit(this.prescription);
    }

    onPrint(): void {
        this.print.emit(this.prescription);
    }
}
