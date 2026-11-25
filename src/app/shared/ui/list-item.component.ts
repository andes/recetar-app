import { Component, Input, Output, EventEmitter, booleanAttribute } from '@angular/core';
import { UiCardComponent } from './card.component';

@Component({
    standalone: true,
    selector: 'ui-list-item',
    imports: [UiCardComponent],
    template: `
        <ui-card
            class="list-item selectable"
            [class.selected]="selected"
            [class.compact-actions]="compactActions"
            [bordered]="bordered"
            tabindex="0"
            role="button"
            (click)="select.emit()"
            (keydown.enter)="select.emit()">
            <div class="list-main">
                <div class="list-icon" [class.is-hidden]="!hasIcon">
                    <ng-content select="[itemIcon]"></ng-content>
                </div>
                <div class="list-content">
                    <ng-content select="[itemContent]"></ng-content>
                </div>
            </div>
            <div
                class="list-side"
                [class.is-hidden]="!hasActions"
                [class.icon-actions]="iconActions"
                (click)="$event.stopPropagation()">
                <ng-content select="[itemActions]"></ng-content>
            </div>
        </ui-card>
    `,
    styles: [`
        :host {
            display: flex;
            width: 100%;
            min-width: 0;
        }

        .list-item {
            width: 100%;
            min-width: 0;
            cursor: pointer;
        }

        .list-item ::ng-deep .ui-card-body {
            display: flex;
            flex-direction: column;
            padding: 0;
            min-width: 0;
        }

        .list-main {
            display: flex;
            flex: 1;
            min-width: 0;
            align-items: center;
        }

        .list-icon {
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            padding-left: var(--space-4);
        }

        .list-content {
            flex: 1;
            min-width: 0;
            padding: var(--space-3) var(--space-4);
        }

        .list-content ::ng-deep [itemContent] {
            display: flex;
            flex-direction: column;
            gap: var(--space-2);
            min-width: 0;
            width: 100%;
        }

        .list-side {
            flex-shrink: 0;
            padding: var(--space-3) var(--space-4);
            border-top: 1px solid var(--border-color);
        }

        .list-icon.is-hidden,
        .list-side.is-hidden {
            display: none;
        }

        .list-side ::ng-deep [itemActions] {
            display: flex;
            flex-direction: row;
            justify-content: flex-end;
            align-items: stretch;
            gap: var(--space-1);
            width: 100%;
        }

        @media (min-width: 769px) {
            .list-item ::ng-deep .ui-card-body {
                flex-direction: row;
            }

            .list-side {
                display: flex;
                align-items: center;
                width: 200px;
                padding: var(--space-4);
                border-top: none;
            }

            .list-side.icon-actions {
                width: 144px;
            }

            .list-side ::ng-deep [itemActions] {
                flex-direction: column;
                justify-content: center;
            }

            .list-side.icon-actions ::ng-deep [itemActions] {
                flex-direction: row;
                justify-content: flex-end;
                align-items: center;
            }

            .list-side.compact-actions {
                width: 56px;
                padding: var(--space-1);
            }

            .list-side.compact-actions ::ng-deep [itemActions] {
                flex-direction: row;
                justify-content: center;
                align-items: center;
            }
        }

        @media (max-width: 768px) {
            .list-item.compact-actions ::ng-deep .ui-card-body {
                flex-direction: row;
            }

            .list-item.compact-actions .list-side {
                width: 56px;
                padding: var(--space-1);
                border-top: none;
            }

            .list-item.compact-actions .list-side ::ng-deep [itemActions] {
                justify-content: center;
            }
        }
    `]
})
export class UiListItemComponent {
    @Input() selected = false;
    @Input({ transform: booleanAttribute }) hasIcon = false;
    @Input({ transform: booleanAttribute }) hasActions = true;
    @Input({ transform: booleanAttribute }) iconActions = false;
    @Input({ transform: booleanAttribute }) compactActions = false;
    @Input({ transform: booleanAttribute }) bordered = false;
    @Output() select = new EventEmitter<void>();
}
