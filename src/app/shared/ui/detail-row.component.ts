import { Component, Input, booleanAttribute } from '@angular/core';

@Component({
    standalone: true,
    selector: 'ui-detail-row',
    template: `
        <div class="detail-row">
            <span class="detail-label">{{ label }}</span>
            <span class="detail-value" [class.mono]="mono">
                <ng-content>{{ value }}</ng-content>
            </span>
        </div>
    `,
    styles: [`
        :host {
            display: block;
            border-bottom: 1px solid var(--border-translucent);
        }

        :host(:first-child) {
            border-top: 1px solid var(--border-translucent);
        }

        .detail-row {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: var(--space-5);
            padding: 10px 0;
        }

        .detail-label {
            flex: none;
            font-size: 12.5px;
            color: var(--text-secondary);
        }

        .detail-value {
            margin: 0;
            min-width: 0;
            font-size: 13px;
            font-weight: 500;
            color: var(--text-primary);
            text-align: right;
            overflow-wrap: anywhere;
        }
    `]
})
export class UiDetailRowComponent {
    @Input() label = '';
    @Input() value?: string | number | null;
    @Input({ transform: booleanAttribute }) mono = false;
}
