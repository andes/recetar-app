import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '@auth/services/auth.service';
import { NotificationService } from '@shared/services/notification.service';
import { FormFieldComponent } from '@shared/components/form-field/form-field.component';
import { UiAlertComponent } from '@shared/ui/alert.component';
import { UiCardComponent } from '@shared/ui/card.component';
import { normalizeHttpError } from '@shared/utils/http-error.util';
import { resolveErrorPresentation } from '@shared/utils/error-presentation.util';

@Component({
    selector: 'app-forgot',
    templateUrl: './forgot.component.html',
    styleUrls: ['./forgot.component.sass'],
    standalone: true,
    imports: [
        ReactiveFormsModule,
        RouterModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        FormFieldComponent,
        UiCardComponent,
        UiAlertComponent
    ]
})
export class ForgotComponent implements OnInit {

    forgotForm: FormGroup;
    error: string | null = null;
    errorDescription: string | null = null;
    submitted = false;
    showSubmit = false;
    mailEnviado = false;

    constructor(
        private fBuilder: FormBuilder,
        private authService: AuthService,
        private router: Router,
        private notification: NotificationService
    ) { }

    ngOnInit(): void {
        this.initforgotForm();
    }

    initforgotForm(): void {
        this.forgotForm = this.fBuilder.group({
            usuario: ['', [Validators.required]]
        });
    }

    cancelar() {
        this.router.navigate(['/auth/login']);
    }

    onSubmit(): void {
        this.submitted = true;
        this.error = null;
        this.errorDescription = null;

        if (this.forgotForm.invalid) {
            return;
        }

        this.showSubmit = true;
        this.authService.setValidationTokenAndNotify(this.forgotForm.value).subscribe({
            next: data => {
                if (data.status === 'ok') {
                    this.mailEnviado = true;
                }
                this.notification.success(data.msg || 'Te enviamos un email con instrucciones para restablecer tu contraseña.');
                this.showSubmit = false;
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

    get usuario(): AbstractControl {
        return this.forgotForm.get('usuario');
    }
}
