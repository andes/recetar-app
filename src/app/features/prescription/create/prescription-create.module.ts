import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { PrescriptionCreateRoutingModule, routingComponents } from './prescription-create-routing.module';
import { FlexLayoutModule } from '@angular/flex-layout';
import { SharedModule } from '@shared/shared.module';
import { MatCardModule } from '@angular/material/card';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatBadgeModule } from '@angular/material/badge';
import { MatPaginatorModule } from '@angular/material/paginator';
import { UiSelectComponent } from '@shared/ui/select.component';
import { EditPatientComponent } from '@shared/components/edit-patient/edit-patient.component';
import { FormFieldComponent } from '@shared/components/form-field/form-field.component';
import { PatientItemComponent } from './components/patient-item/patient-item.component';
import { MedicationItemComponent } from '@shared/ui/medication-item.component';
import { MedicationSearchComponent } from '@shared/components/medication-search/medication-search.component';
import { UiAlertComponent } from '@shared/ui/alert.component';
import { UiBadgeChipComponent } from '@shared/ui/badge-chip.component';
import { UiPatientAvatarComponent } from '@shared/ui/patient-avatar.component';
import { UiMedAvatarComponent } from '@shared/ui/med-avatar.component';
import { DocumentTabsComponent } from './pages/new-prescription/document-tabs/document-tabs.component';
import { CertificateFormComponent } from './pages/new-prescription/certificate-form/certificate-form.component';
import { PracticeFormComponent } from './pages/new-prescription/practice-form/practice-form.component';
import { OsSearchComponent } from '@shared/components/os-search/os-search.component';
import { UiDateFieldComponent } from '@shared/ui/date-field.component';
import { UiTabsComponent } from '@shared/ui/tabs.component';
import { PatientDetailDialogComponent } from '@features/patients/components/patient-detail-dialog/patient-detail-dialog.component';

@NgModule({
    declarations: [
        routingComponents,
        DocumentTabsComponent,
        CertificateFormComponent,
        PracticeFormComponent,
    ],
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        PrescriptionCreateRoutingModule,
        FlexLayoutModule,
        SharedModule,
        MatCardModule,
        MatExpansionModule,
        MatIconModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatChipsModule,
        MatBadgeModule,
        MatPaginatorModule,
        UiSelectComponent,
        EditPatientComponent,
        FormFieldComponent,
        PatientItemComponent,
        MedicationItemComponent,
        MedicationSearchComponent,
        UiAlertComponent,
        UiBadgeChipComponent,
        UiPatientAvatarComponent,
        UiMedAvatarComponent,
        OsSearchComponent,
        UiDateFieldComponent,
        UiTabsComponent,
        PatientDetailDialogComponent,
    ]
})
export class PrescriptionCreateModule { }
