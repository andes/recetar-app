import { Component, ElementRef, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

export type DetailKickerVariant = 'default' | 'success' | 'warning' | 'info';

@Component({
    standalone: true,
    selector: 'ui-detail-panel',
    imports: [CommonModule, MatButtonModule, MatIconModule, MatTooltipModule],
    template: `
        <div class="detail-panel">
            <div class="detail-header" *ngIf="title || kicker">
                <div class="detail-titles">
                    <span class="detail-kicker" [class]="'detail-kicker--' + kickerVariant" *ngIf="kicker">{{ kicker }}</span>
                    <h2 class="detail-title">{{ title }}</h2>
                </div>
                <button matIconButton type="button" class="detail-close" (click)="close.emit()"
                    aria-label="Cerrar detalle" matTooltip="Cerrar">
                    <mat-icon>close</mat-icon>
                </button>
            </div>
            <div #detailScroll class="detail-scroll">
                <ng-content select="[detailTags]"></ng-content>
                <ng-content></ng-content>
            </div>
        </div>
    `,
    styles: [`
        :host {
            display: flex;
            flex-direction: column;
            flex: 1;
            min-height: 0;
            width: 100%;
        }

        .detail-panel {
            display: flex;
            flex-direction: column;
            flex: 1;
            min-height: 0;
            overflow: hidden;
            color: var(--text-primary);
        }

        .detail-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 14px;
            padding: var(--space-6) var(--detail-panel-padding-x, var(--space-6)) 18px;
            flex-shrink: 0;
        }

        .detail-header:empty {
            display: none;
        }

        .detail-titles {
            min-width: 0;
        }

        .detail-kicker {
            display: block;
            margin-bottom: var(--space-2);
            font-size: 10.5px;
            font-weight: 600;
            letter-spacing: 0.13em;
            text-transform: uppercase;
            color: var(--secondary);
        }

        .detail-kicker--success { color: var(--success-text); }
        .detail-kicker--warning { color: var(--warning-text); }
        .detail-kicker--info { color: var(--info-text); }

        .detail-title {
            margin: 0;
            font-size: 21px;
            font-weight: 600;
            line-height: 1.22;
            letter-spacing: -0.015em;
            color: var(--text-primary);
            overflow-wrap: anywhere;
        }

        .detail-close.mat-mdc-icon-button {
            flex-shrink: 0;
            width: 34px;
            height: 34px;
            padding: 0;
            margin-top: -4px;
            margin-right: var(--detail-panel-close-offset, -6px);
            border-radius: var(--radius-sm);
            background: transparent;
            color: var(--text-secondary);
        }

        .detail-close.mat-mdc-icon-button:hover {
            background: var(--bg-over-body);
            color: var(--text-primary);
        }

        .detail-scroll {
            flex: 1;
            min-height: 0;
            overflow-y: auto;
            padding: 0 var(--detail-panel-padding-x, var(--space-6)) var(--space-6);
            display: flex;
            flex-direction: column;
            gap: var(--space-3);
        }

        .detail-scroll ::ng-deep [detailTags] {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 5px var(--space-2);
        }
    `]
})
export class UiDetailPanelComponent implements OnChanges {
    @Input() kicker = '';
    @Input() kickerVariant: DetailKickerVariant = 'default';
    @Input() title = '';
    @Output() close = new EventEmitter<void>();
    @ViewChild('detailScroll') private detailScroll?: ElementRef<HTMLElement>;

    ngOnChanges(changes: SimpleChanges): void {
        if (!this.isChange(changes, 'title') && !this.isChange(changes, 'kicker')) { return; }
        this.scrollToTop();
    }

    scrollToTop(): void {
        const el = this.detailScroll?.nativeElement;
        if (!el) { return; }
        el.scrollTop = 0;
        el.scrollLeft = 0;
    }

    private isChange(changes: SimpleChanges, key: string): boolean {
        return !!changes[key] && !changes[key].firstChange;
    }
}
