import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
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
    selector: 'app-recovery-password',
    templateUrl: './recovery-password.component.html',
    styleUrls: ['./recovery-password.component.sass'],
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
export class RecoveryComponent implements OnInit, OnDestroy {

    recoveryForm: FormGroup;
    hideNewPassword = true;
    hideConfirmPassword = true;
    error: string | null = null;
    errorDescription: string | null = null;
    submitted = false;
    showSubmit = false;
    private token: string | null = null;
    private destroy$ = new Subject<void>();

    constructor(
        private fBuild: FormBuilder,
        private authService: AuthService,
        private router: Router,
        private notification: NotificationService,
        private location: Location,
        private activateRouter: ActivatedRoute
    ) { }

    ngOnInit(): void {
        this.initrecoveryForm();
    }

    initrecoveryForm(): void {
        this.token = this.activateRouter.snapshot.paramMap.get('token');
        this.recoveryForm = this.fBuild.group({
            newPassword: ['', [
                Validators.required,
                Validators.minLength(8)
            ]],
            confirmPassword: ['', [
                Validators.required,
                this.matchValues('newPassword'),
            ]]
        },
            { validators: this.checkPasswords });
    }

    onSubmit(): void {
        this.submitted = true;
        this.error = null;
        this.errorDescription = null;

        if (this.recoveryForm.invalid) {
            return;
        }

        const token = this.token;
        if (!token) {
            this.error = 'El enlace de recuperación no es válido';
            this.errorDescription = 'Solicitá un nuevo enlace para restablecer tu contraseña.';
            return;
        }

        this.showSubmit = true;
        this.authService.recoverPassword({
            newPassword: this.newPassword.value,
            authenticationToken: token
        }).subscribe({
            next: res => {
                this.showSubmit = false;
                timer(3000)
                    .pipe(takeUntil(this.destroy$))
                    .subscribe(() => {
                        this.router.navigate(['/auth/login']);
                    });
                this.notification.success(res || 'Contraseña actualizada correctamente');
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

    checkPasswords(group: FormGroup) {
        const password = group.get('newPassword').value;
        const confirmPassword = group.get('confirmPassword').value;

        return password === confirmPassword ? null : { notSame: true };
    }

    matchValues(matchTo: string): (AbstractControl) => ValidationErrors | null {
        return (control: AbstractControl): ValidationErrors | null => {
            return !!control.parent &&
                !!control.parent.value &&
                control.value === control.parent.controls[matchTo].value
                ? null
                : { isMatching: false };
        };
    }

    backClicked() {
        this.location.back();
    }

    get confirmPassword(): AbstractControl {
        return this.recoveryForm.get('confirmPassword');
    }

    get newPassword(): AbstractControl {
        return this.recoveryForm.get('newPassword');
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
