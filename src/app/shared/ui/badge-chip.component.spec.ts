import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UiBadgeChipComponent } from './badge-chip.component';

describe('UiBadgeChipComponent', () => {
    let fixture: ComponentFixture<UiBadgeChipComponent>;
    let component: UiBadgeChipComponent;

    const chip = (): HTMLElement => fixture.nativeElement.querySelector('mat-chip');

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [UiBadgeChipComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(UiBadgeChipComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('no muestra punto por defecto', () => {
        expect(fixture.nativeElement.querySelector('.badge-dot')).toBeNull();
    });

    it('con ghost aplica la clase ghost y muestra el punto con color semántico', () => {
        component.variant = 'success';
        component.ghost = true;
        fixture.detectChanges();

        expect(chip().classList).toContain('ghost');
        expect(chip().classList).toContain('success');
        expect(fixture.nativeElement.querySelector('.badge-dot')).toBeTruthy();
    });

    it('con ghost y status resuelve la clase de variante para colorear texto, punto e ícono', () => {
        component.status = 'validado';
        component.ghost = true;
        fixture.detectChanges();

        expect(chip().classList).toContain('ghost');
        expect(chip().classList).toContain('success');
        expect(fixture.nativeElement.textContent).toContain('Validado');
        expect(fixture.nativeElement.querySelector('.badge-dot')).toBeTruthy();
    });

    it('con ghost y variante primary aplica la clase primary', () => {
        component.variant = 'primary';
        component.ghost = true;
        fixture.detectChanges();

        expect(chip().classList).toContain('ghost');
        expect(chip().classList).toContain('primary');
    });

    it('con ghost e icon no muestra el punto y conserva el icono', () => {
        component.ghost = true;
        component.icon = 'verified_user';
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.badge-dot')).toBeNull();
        expect(fixture.nativeElement.querySelector('mat-icon')).toBeTruthy();
    });

    it('resuelve label y variante desde status', () => {
        component.status = 'vencida';
        fixture.detectChanges();

        expect(chip().classList).toContain('error');
        expect(fixture.nativeElement.textContent).toContain('Vencida');
    });
});
