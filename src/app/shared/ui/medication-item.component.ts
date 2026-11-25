import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PrescriptionItemResult, FrequentMedication } from '@shared/models/medication.types';
import { VademecumEntry } from '@interfaces/vademecum';
import { CapitalizePipe } from '../pipes/capitalize.pipe';
import { UiBadgeChipComponent } from './badge-chip.component';

@Component({
    standalone: true,
    selector: 'app-medication-item',
    imports: [CommonModule, CapitalizePipe, UiBadgeChipComponent],
    host: {
        '[class.variant-search]': 'variant === \'search\'',
        '[class.variant-detail]': 'variant === \'detail\'',
    },
    template: `
        <div class="med-info">
            <div class="med-search-row">
                <div class="med-search-name text-subtitle" [title]="medName">
                    {{ medName | titlecase }}
                </div>

                <div class="med-search-badges" *ngIf="variant !== 'detail' && medPrice != null">
                    <ui-badge-chip variant="info">
                        {{ medPriceLabel }}
                    </ui-badge-chip>
                </div>
            </div>

            <div class="med-detail text-xs mono text-secondary" [title]="medSearchDetail">
                {{ medSearchDetail | capitalize }}
            </div>
        </div>

        <div class="med-price" *ngIf="variant === 'detail' && medPrice != null">
            <ui-badge-chip variant="info">
                {{ medPriceLabel }}
            </ui-badge-chip>
        </div>
    `,
    styles: [`
        :host {
            display: flex;
            flex: 1;
            align-items: center;
            gap: var(--space-3);
            min-width: 0;
        }

        :host(.variant-search) {
            display: block;
            width: 100%;
        }

        :host(.variant-detail) {
            width: 100%;
        }

        .med-info {
            display: flex;
            flex-direction: column;
            gap: var(--space-1);
            flex: 1;
            width: 100%;
            min-width: 0;
        }

        .med-search-row {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            min-width: 0;
        }

        .med-search-badges {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            flex-wrap: nowrap;
            flex-shrink: 0;
        }

        .med-price {
            display: flex;
            align-items: center;
            flex-shrink: 0;
        }

        .med-search-name {
            flex: 1;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .med-detail {
            min-width: 0;
            overflow: hidden;
            white-space: nowrap;
            text-overflow: ellipsis;
        }
    `]
})
export class MedicationItemComponent {
    @Input({ required: true }) medication!: VademecumEntry | PrescriptionItemResult | FrequentMedication;
    @Input() variant: 'search' | 'frequent' | 'detail' = 'frequent';

    get medName(): string {
        if ('entry' in this.medication) { return this.medication.entry.nombre; }
        if ('concept' in this.medication) { return this.medication.concept.term; }
        if ('nombre' in this.medication) { return this.medication.nombre; }
        return this.medication.name;
    }

    get medDetail(): string {
        if ('entry' in this.medication) {
            return [this.drugLabel(this.medication.entry), this.medication.entry.accion_descrip, this.medication.entry.presentacion]
                .filter(Boolean).join(' | ');
        }
        if ('concept' in this.medication) { return this.medication.concept.fsn; }
        if ('kind' in this.medication) {
            return [this.medication.actionDesc, this.medication.presentation]
                .filter(Boolean).join(' | ');
        }
        return [this.drugLabel(this.medication), this.medication.accion_descrip, this.medication.presentacion]
            .filter(Boolean).join(' | ');
    }

    get medSearchDetail(): string {
        return this.medDetail.replace(/ \| /g, ' · ');
    }

    private drugLabel(e: VademecumEntry): string {
        return e.droga_descrip
            ? [e.droga_descrip, e.potencia].filter(Boolean).join(' ')
            : '';
    }

    get medPrice(): number | null {
        if ('entry' in this.medication) { return this.medication.entry.precio ?? null; }
        if ('concept' in this.medication) { return null; }
        if ('nombre' in this.medication) { return this.medication.precio ?? null; }
        return this.medication.price || null;
    }

    get medPriceLabel(): string {
        const p = this.medPrice;
        return p != null ? `$${p.toFixed(2)}` : '';
    }
}
