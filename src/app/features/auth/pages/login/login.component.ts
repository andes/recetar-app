import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs/operators';
import { AuthService } from '@auth/services/auth.service';
import { AmbitoService } from '@auth/services/ambito.service';
import { CanvasComponent } from '@shared/components/layout/canvas/canvas.component';
import { FormFieldComponent } from '@shared/components/form-field/form-field.component';
import { UiAlertComponent } from '@shared/ui';
import { normalizeHttpError } from '@shared/utils/http-error.util';
import { ErrorAction, ErrorAlertVariant, resolveErrorPresentation } from '@shared/utils/error-presentation.util';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.sass'],
    standalone: true,
    imports: [
        ReactiveFormsModule,
        RouterModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        CanvasComponent,
        FormFieldComponent,
        UiAlertComponent,
    ]
})
export class LoginComponent implements OnInit {

    loginForm: FormGroup;
    serverError: string | null = null;
    serverErrorDescription: string | null = null;
    serverErrorVariant: ErrorAlertVariant = 'error';
    serverErrorAction: ErrorAction | null = null;
    isSubmitting = false;
    hide = true;
    submitted = false;
    readonly loginErrors: Record<string, string> = { required: 'Este campo es obligatorio' };

    constructor(
        private fBuilder: FormBuilder,
        private authService: AuthService,
        private ambitoSrevice: AmbitoService,
        private router: Router
    ) { }

    ngOnInit(): void {
        this.initLoginForm();
    }

    initLoginForm(): void {
        this.loginForm = this.fBuilder.group({
            identifier: ['', [Validators.required]],
            password: ['', [Validators.required]]
        });
    }

    onSubmit(): void {
        this.submitted = true;
        this.serverError = null;
        this.serverErrorDescription = null;
        this.serverErrorVariant = 'error';
        this.serverErrorAction = null;

        if (this.loginForm.invalid) {
            return;
        }

        this.isSubmitting = true;
        this.authService.login(this.loginForm.value)
            .pipe(finalize(() => { this.isSubmitting = false; }))
            .subscribe({
                next: () => {
                    if (this.authService.isProfessionalBothRoles()) {
                        // user will select ambito in selector
                    } else if (this.authService.isProfessionalPublicRole() || this.authService.isPharmacistsPublicRole()) {
                        this.ambitoSrevice.setAmbito('publico');
                    } else if (this.authService.isProfessionalRole() || this.authService.isPharmacistsRole()) {
                        this.ambitoSrevice.setAmbito('privado');
                    }
                    this.router.navigate(['/dashboard']);
                },
                error: err => {
                    const normalized = normalizeHttpError(err);
                    const presentation = resolveErrorPresentation(normalized);
                    const isPasswordExpired = normalized.code === 'AUTH_PASSWORD_EXPIRED'
                        || /vencid/i.test(normalized.message);

                    this.serverError = presentation.title;
                    this.serverErrorDescription = isPasswordExpired
                        ? 'Presioná el botón Restablecer para generar una nueva contraseña.'
                        : presentation.description;
                    this.serverErrorVariant = isPasswordExpired ? 'warning' : presentation.variant;
                    this.serverErrorAction = isPasswordExpired
                        ? { label: 'Restablecer', route: '/auth/forgot-password' }
                        : presentation.action;

                    this.password.reset();
                    this.loginForm.markAsUntouched();
                    this.submitted = false;
                }
            });
    }

    get identifier(): AbstractControl { return this.loginForm.get('identifier'); }
    get password(): AbstractControl { return this.loginForm.get('password'); }

    newUser() { this.router.navigate(['/auth/new-user']); }
    newUserPharmacist() { this.router.navigate(['/auth/new-user-pharmacist']); }

    togglePasswordVisibility() {
        this.hide = !this.hide;
    }
}
