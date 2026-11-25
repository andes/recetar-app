import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UiCardComponent } from './card.component';

describe('UiCardComponent', () => {
    let fixture: ComponentFixture<UiCardComponent>;
    let component: UiCardComponent;

    const card = (): HTMLElement => fixture.nativeElement.querySelector('.ui-card') as HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [UiCardComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(UiCardComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('por defecto no aplica la variante secondary ni flush', () => {
        expect(card().classList).not.toContain('secondary');
        expect(card().classList).not.toContain('flush');
    });

    it('aplica la variante secondary', () => {
        component.variant = 'secondary';
        fixture.detectChanges();

        expect(card().classList).toContain('secondary');
    });

    it('flush elimina el padding del body', () => {
        component.flush = true;
        fixture.detectChanges();

        const body = fixture.nativeElement.querySelector('.ui-card-body') as HTMLElement;
        expect(card().classList).toContain('flush');
        expect(getComputedStyle(body).paddingTop).toBe('0px');
    });
});
