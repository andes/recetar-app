import { Component, Input, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    standalone: true,
    encapsulation: ViewEncapsulation.None,
    selector: 'ui-draft-tag',
    imports: [CommonModule],
    template: `
        <div class="draft-tag" [class.pill]="variant === 'pill'">
            <span class="draft-tag-pulse"></span>
            <small class="draft-tag-label">{{ label }}</small>
            <small class="draft-tag-hint" *ngIf="hint">{{ hint }}</small>
        </div>
    `,
    styles: [`
        .draft-tag {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            padding: calc(var(--space-2) + 2px) var(--space-4);
            color: var(--secondary);
            border-bottom: 1px solid var(--secondary-200);
        }

        .draft-tag-label {
            flex-shrink: 0;
            font-weight: 500;
            font-size: 12px;
        }

        .draft-tag-hint {
            margin-left: auto;
            color: var(--secondary);
            font-size: 12px;
        }

        .draft-tag-pulse {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: var(--secondary);
            box-shadow: 0 0 0 4px color-mix(in srgb, var(--secondary) 18%, transparent);
            animation: draft-tag-pulse 1.6s infinite;
            flex-shrink: 0;
        }

        .draft-tag.pill {
            display: inline-flex;
            align-items: center;
            gap: var(--space-2);
            padding: var(--space-1) var(--space-2);
            border: 1px solid var(--secondary-100);
            border-radius: var(--radius-full);
            background: var(--bg-card);
            color: var(--text-primary);
        }

        .draft-tag.pill .draft-tag-label {
            color: var(--text-primary);
            font-weight: 600;
            line-height: 1.2;
        }

        .draft-tag.pill .draft-tag-pulse {
            width: 7px;
            height: 7px;
            background: var(--error-fill);
            box-shadow: 0 0 0 4px color-mix(in srgb, var(--error-fill) 18%, transparent);
            animation: draft-tag-pill-pulse 2.1s infinite;
        }

        @keyframes draft-tag-pulse {
            0% {
                box-shadow: 0 0 0 0 color-mix(in srgb, var(--secondary) 40%, transparent);
            }
            70% {
                box-shadow: 0 0 0 8px color-mix(in srgb, var(--secondary) 0%, transparent);
            }
            100% {
                box-shadow: 0 0 0 0 color-mix(in srgb, var(--secondary) 0%, transparent);
            }
        }

        @keyframes draft-tag-pill-pulse {
            0% {
                box-shadow: 0 0 0 0 color-mix(in srgb, var(--warning-fill) 55%, transparent);
            }
            70% {
                box-shadow: 0 0 0 6px color-mix(in srgb, var(--warning-fill) 0%, transparent);
            }
            100% {
                box-shadow: 0 0 0 0 color-mix(in srgb, var(--warning-fill) 0%, transparent);
            }
        }

        @media (prefers-reduced-motion: reduce) {
            .draft-tag-pulse {
                animation: none;
            }
        }
    `]
})
export class UiDraftTagComponent {
    @Input() label = 'Borrador';
    @Input() hint = '';
    @Input() variant: 'bar' | 'pill' = 'bar';
}


