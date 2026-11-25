import { Component, DebugElement } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BehaviorSubject } from 'rxjs';
import { CanvasComponent } from './canvas.component';
import { BreakpointService } from '@shared/services/breakpoint.service';

class BreakpointServiceMock {
    isMobile$ = new BehaviorSubject(false);
    isCompact$ = new BehaviorSubject(false);

    isMobile(): boolean {
        return this.isMobile$.value;
    }

    isCompact(): boolean {
        return this.isCompact$.value;
    }
}

@Component({
    standalone: true,
    imports: [CanvasComponent],
    template: `
        <app-canvas
            [noCard]="noCard"
            [showHeader]="showHeader"
            [showFooter]="showFooter"
            [showSidebar]="false"
            [flush]="flush">
            <div class="projected-content">hello</div>
        </app-canvas>
    `
})
class TestHostComponent {
    noCard = false;
    showHeader = false;
    showFooter = false;
    flush = false;
}

describe('CanvasComponent', () => {
    let hostFixture: ComponentFixture<TestHostComponent>;
    let host: TestHostComponent;
    let canvasDebug: DebugElement;
    let contentInner: DebugElement;
    let breakpoint: BreakpointServiceMock;

    beforeEach(waitForAsync(() => {
        breakpoint = new BreakpointServiceMock();
        TestBed.configureTestingModule({
            imports: [TestHostComponent],
            providers: [
                { provide: BreakpointService, useValue: breakpoint }
            ]
        }).compileComponents();
    }));

    beforeEach(() => {
        localStorage.clear();
        hostFixture = TestBed.createComponent(TestHostComponent);
        host = hostFixture.componentInstance;
        hostFixture.detectChanges();
        canvasDebug = hostFixture.debugElement.query(By.directive(CanvasComponent));
        contentInner = canvasDebug.query(By.css('.canvas-content-inner'));
    });

    it('should create the canvas', () => {
        expect(canvasDebug.componentInstance).toBeTruthy();
    });

    it('renders the mat-card wrapper by default (noCard=false)', () => {
        expect(canvasDebug.query(By.css('mat-card.canvas-card'))).toBeTruthy();
        expect(contentInner.nativeElement.classList.contains('no-card')).toBeFalse();
    });

    it('omits the mat-card wrapper and adds the no-card class when noCard=true', () => {
        host.noCard = true;
        hostFixture.detectChanges();

        expect(canvasDebug.query(By.css('mat-card.canvas-card'))).toBeNull();
        expect(contentInner.nativeElement.classList.contains('no-card')).toBeTrue();
    });

    it('still projects the consumer content in both modes', () => {
        expect(hostFixture.debugElement.query(By.css('.projected-content'))).toBeTruthy();

        host.noCard = true;
        hostFixture.detectChanges();

        expect(hostFixture.debugElement.query(By.css('.projected-content'))).toBeTruthy();
    });

    it('hides the header and footer when those inputs are false', () => {
        expect(hostFixture.debugElement.query(By.css('app-header'))).toBeNull();
        expect(hostFixture.debugElement.query(By.css('app-footer'))).toBeNull();
    });

    it('applies has-header only when the header is shown', () => {
        expect(canvasDebug.nativeElement.classList.contains('has-header')).toBeFalse();

        host.showHeader = true;
        hostFixture.detectChanges();

        expect(canvasDebug.nativeElement.classList.contains('has-header')).toBeTrue();
    });

    it('adds flush to the body and content inner when flush=true', () => {
        host.flush = true;
        hostFixture.detectChanges();

        expect(canvasDebug.query(By.css('.canvas-body.flush'))).toBeTruthy();
        expect(contentInner.nativeElement.classList.contains('flush')).toBeTrue();
    });

    it('colapsa automáticamente al entrar en modo compacto', () => {
        const canvas = canvasDebug.componentInstance as CanvasComponent;
        expect(canvas.sidebarCollapsed).toBeFalse();

        breakpoint.isCompact$.next(true);
        expect(canvas.sidebarCollapsed).toBeTrue();

        breakpoint.isCompact$.next(false);
        expect(canvas.sidebarCollapsed).toBeFalse();
    });

    it('persiste el colapso manual en localStorage', () => {
        const canvas = canvasDebug.componentInstance as CanvasComponent;

        canvas.toggleSidebar();
        expect(canvas.sidebarCollapsed).toBeTrue();
        expect(localStorage.getItem('sidebar_collapsed')).toBe('true');

        canvas.toggleSidebar();
        expect(canvas.sidebarCollapsed).toBeFalse();
        expect(localStorage.getItem('sidebar_collapsed')).toBeNull();
    });

    it('respeta la preferencia manual al volver de compacto', () => {
        const canvas = canvasDebug.componentInstance as CanvasComponent;

        canvas.toggleSidebar();
        expect(canvas.sidebarCollapsed).toBeTrue();

        breakpoint.isCompact$.next(true);
        expect(canvas.sidebarCollapsed).toBeTrue();

        breakpoint.isCompact$.next(false);
        expect(canvas.sidebarCollapsed).toBeTrue();
    });

    it('renderiza el footer dentro del canvas-body cuando showFooter=true', () => {
        host.showFooter = true;
        hostFixture.detectChanges();

        const body = canvasDebug.query(By.css('.canvas-body'));
        expect(body.query(By.css('app-footer'))).toBeTruthy();
    });
});
