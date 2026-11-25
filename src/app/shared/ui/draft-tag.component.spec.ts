import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UiDraftTagComponent } from './draft-tag.component';

describe('UiDraftTagComponent', () => {
    let fixture: ComponentFixture<UiDraftTagComponent>;
    let component: UiDraftTagComponent;

    const tag = (): HTMLElement => fixture.nativeElement.querySelector('.draft-tag') as HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [UiDraftTagComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(UiDraftTagComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('por defecto muestra la variante bar con label e hint', () => {
        component.hint = 'Aún no fue firmado ni enviado al paciente.';
        fixture.detectChanges();

        expect(tag().classList).not.toContain('pill');
        expect(tag().textContent).toContain('Borrador');
        expect(tag().textContent).toContain('Aún no fue firmado ni enviado al paciente.');
    });

    it('la variante pill usa el pulso ámbar', () => {
        component.variant = 'pill';
        fixture.detectChanges();

        const pulse = fixture.nativeElement.querySelector('.draft-tag-pulse') as HTMLElement;
        expect(tag().classList).toContain('pill');
        expect(tag().textContent).toContain('Borrador');
        expect(getComputedStyle(pulse).animationName).toContain('draft-tag-pill-pulse');
    });
});
