import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Location } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subject, timer } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '@auth/services/auth.service';
import { NotificationService } from '@shared/services/notification.service';
import { FormFieldComponent } from '@shared/components/form-field/form-field.component';
import { UiAlertComponent } from '@shared/ui/alert.component';
import { UiCardComponent } from '@shared/ui/card.component';
import { normalizeHttpError } from '@shared/utils/http-error.util';
import { resolveErrorPresentation } from '@shared/utils/error-presentation.util';

@Component({
    selector: 'app-reset-password',
    templateUrl: './reset-password.component.html',
    styleUrls: ['./reset-password.component.sass'],
    standalone: true,
    imports: [
        ReactiveFormsModule,
        RouterModule,
        MatIconModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        FormFieldComponent,
        UiCardComponent,
        UiAlertComponent
    ]
})
export class ResetPasswordComponent implements OnInit, OnDestroy {

    resetForm: FormGroup;
    hideOldPassword = true;
    hideNewPassword = true;
    error: string | null = null;
    errorDescription: string | null = null;
    submitted = false;
    showSubmit = false;
    private destroy$ = new Subject<void>();

    constructor(
        private fBuild: FormBuilder,
        private authService: AuthService,
        private router: Router,
        private notification: NotificationService,
        private location: Location
    ) { }

    ngOnInit(): void {
        this.initResetForm();
    }

    initResetForm() {
        this.resetForm = this.fBuild.group({
            oldPassword: ['', [Validators.required]],
            newPassword: ['', [Validators.required, Validators.minLength(8)]]
        });
    }

    onSubmit(): void {
        this.submitted = true;
        this.error = null;
        this.errorDescription = null;

        if (this.resetForm.invalid) {
            return;
        }

        this.showSubmit = true;
        this.authService.resetPassword(this.resetForm.value).subscribe({
            next: res => {
                this.showSubmit = false;
                timer(3000)
                    .pipe(takeUntil(this.destroy$))
                    .subscribe(() => {
                        if (this.authService.isPharmacistsRole()) {
                            this.router.navigate(['/farmacias/recetas/dispensar']);
                        } else if (this.authService.isProfessionalRole()) {
                            this.router.navigate(['/profesionales/recetas/nueva']);
                        }
                    });

                const message = res.message || res.mensaje || 'Contraseña cambiada exitosamente';
                this.notification.success(message);
            },
            error: err => {
                const normalized = normalizeHttpError(err);
                const presentation = resolveErrorPresentation(normalized);
                this.error = presentation.title;
                this.errorDescription = presentation.description;
                this.showSubmit = false;
            }
        });
    }

    backClicked() {
        this.location.back();
    }

    get oldPassword(): AbstractControl {
        return this.resetForm.get('oldPassword');
    }

    get newPassword(): AbstractControl {
        return this.resetForm.get('newPassword');
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
