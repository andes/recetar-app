import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SharedModule } from '@shared/shared.module';
import { UiToggleComponent } from '@shared/ui/toggle.component';
import { UiDateFieldComponent } from '@shared/ui/date-field.component';
import { UiCardComponent } from '@shared/ui/card.component';
import { UiPaginatorComponent } from '@shared/ui/paginator.component';
import { UiSearchBarComponent } from '@shared/ui/search-bar.component';
import { UiDrawerComponent } from '@shared/ui/drawer.component';
import { UiEmptyStateComponent } from '@shared/ui/empty-state.component';
import { UiListItemComponent } from '@shared/ui/list-item.component';
import { UiMedAvatarComponent } from '@shared/ui/med-avatar.component';
import { UiEntityComponent } from '@shared/ui/entity.component';
import { UiBadgeChipComponent } from '@shared/ui/badge-chip.component';
import { UiDetailPanelComponent } from '@shared/ui/detail-panel.component';
import { UiDetailRowComponent } from '@shared/ui/detail-row.component';
import { UiDetailSectionComponent } from '@shared/ui/detail-section.component';
import { UiResultsListComponent } from '@shared/ui/results-list.component';
import { UiFieldInputComponent } from '@shared/ui/field-input.component';
import { UiResultsToolbarComponent } from '@shared/ui/results-toolbar.component';
import { ConfirmDialogComponent } from './components/confirm-dialog/confirm-dialog.component';
import { DocumentItemComponent } from './components/document-item/document-item.component';
import { DocumentDetailPanelComponent } from './components/document-detail-panel/document-detail-panel.component';
import { DocumentsRoutingModule, routingComponents } from './documents-routing.module';

@NgModule({
    declarations: [
        routingComponents,
        DocumentItemComponent,
        DocumentDetailPanelComponent,
    ],
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        FlexLayoutModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        SharedModule,
        ConfirmDialogComponent,
        UiToggleComponent,
        UiDateFieldComponent,
        UiCardComponent,
        UiPaginatorComponent,
        UiSearchBarComponent,
        UiDrawerComponent,
        UiEmptyStateComponent,
        UiListItemComponent,
        UiMedAvatarComponent,
        UiEntityComponent,
        UiBadgeChipComponent,
        UiDetailPanelComponent,
        UiDetailRowComponent,
        UiDetailSectionComponent,
        UiResultsListComponent,
        UiFieldInputComponent,
        UiResultsToolbarComponent,
        DocumentsRoutingModule,
    ]
})
export class DocumentsModule { }
