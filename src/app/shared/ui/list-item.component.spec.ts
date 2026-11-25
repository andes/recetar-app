import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiListItemComponent } from './list-item.component';

@Component({
    standalone: true,
    imports: [UiListItemComponent],
    template: `
        <ui-list-item
            [hasIcon]="hasIcon"
            [hasActions]="hasActions"
            [iconActions]="iconActions"
            [compactActions]="compactActions"
            [bordered]="bordered">
            <span itemIcon class="test-icon">icono</span>
            <div itemContent class="test-content">contenido</div>
            <div itemActions class="test-actions">acciones</div>
        </ui-list-item>
    `,
})
class UiListItemHostComponent {
    hasIcon = true;
    hasActions = true;
    iconActions = false;
    compactActions = false;
    bordered = false;
}

describe('UiListItemComponent', () => {
    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [UiListItemHostComponent],
        }).compileComponents();
    });

    it('proyecta icono, contenido y acciones', () => {
        const fixture = TestBed.createComponent(UiListItemHostComponent);
        fixture.detectChanges();

        const compiled = fixture.nativeElement as HTMLElement;
        const iconSlot = compiled.querySelector('.list-icon');
        const contentSlot = compiled.querySelector('.list-content');
        const actionsSlot = compiled.querySelector('.list-side');

        expect(iconSlot?.querySelector('.test-icon')).toBeTruthy();
        expect(contentSlot?.querySelector('.test-content')).toBeTruthy();
        expect(actionsSlot?.querySelector('.test-actions')).toBeTruthy();
    });

    it('marca la columna de acciones para mostrarlas en fila', () => {
        const fixture = TestBed.createComponent(UiListItemHostComponent);
        fixture.componentInstance.iconActions = true;
        fixture.detectChanges();

        const compiled = fixture.nativeElement as HTMLElement;
        const actionsSlot = compiled.querySelector('.list-side');

        expect(actionsSlot?.classList.contains('icon-actions')).toBe(true);
    });

    it('marca la columna compacta para acciones de selección', () => {
        const fixture = TestBed.createComponent(UiListItemHostComponent);
        fixture.componentInstance.compactActions = true;
        fixture.detectChanges();

        const compiled = fixture.nativeElement as HTMLElement;
        const card = compiled.querySelector('.list-item');

        expect(card?.classList.contains('compact-actions')).toBe(true);
    });

    it('marca la tarjeta con borde cuando se pide', () => {
        const fixture = TestBed.createComponent(UiListItemHostComponent);
        fixture.componentInstance.bordered = true;
        fixture.detectChanges();

        const compiled = fixture.nativeElement as HTMLElement;
        const card = compiled.querySelector('.ui-card');

        expect(card?.classList.contains('bordered')).toBe(true);
    });

    it('oculta el icono y las acciones sin desmontar la proyección', () => {
        const fixture = TestBed.createComponent(UiListItemHostComponent);
        const host = fixture.componentInstance;
        host.hasIcon = false;
        host.hasActions = false;
        fixture.detectChanges();

        const compiled = fixture.nativeElement as HTMLElement;
        const iconSlot = compiled.querySelector('.list-icon');
        const actionsSlot = compiled.querySelector('.list-side');

        expect(iconSlot?.classList.contains('is-hidden')).toBe(true);
        expect(actionsSlot?.classList.contains('is-hidden')).toBe(true);
        expect(iconSlot?.querySelector('.test-icon')).toBeTruthy();
        expect(actionsSlot?.querySelector('.test-actions')).toBeTruthy();
    });
});
