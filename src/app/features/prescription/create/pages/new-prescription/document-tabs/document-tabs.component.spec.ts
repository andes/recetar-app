import { CommonModule } from '@angular/common';
import { SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { of } from 'rxjs';
import { AuthService } from '@auth/services/auth.service';
import { Prescriptions } from '@interfaces/prescriptions';
import { Patient } from '@interfaces/patients';
import type { MedicationItem } from '@shared/models/medication.types';
import { DocumentHistoryService, RecentDocumentsResponse } from '@services/document-history.service';
import { UiBadgeChipComponent } from '@shared/ui/badge-chip.component';
import { UiCardComponent } from '@shared/ui/card.component';
import { UiDraftTagComponent } from '@shared/ui/draft-tag.component';
import { UiEmptyStateComponent } from '@shared/ui/empty-state.component';
import { PrescriptionDraftService } from '../../../services/prescription-draft.service';
import { DocumentTabsComponent } from './document-tabs.component';

interface PrescriptionOptions {
    name?: string;
    date?: Date;
    months?: number;
    groupId?: string;
    duplicate?: boolean;
    triplicate?: boolean;
    dispensedAt?: Date;
}

function makePrescription(index: number, options: PrescriptionOptions = {}): Prescriptions {
    const date = options.date ?? new Date(2026, 0, index);
    const name = options.name ?? `Medicamento ${index}`;

    return {
        _id: `rx-${index}`,
        date,
        createdAt: date,
        diagnostic: 'Lumbalgia',
        dispensedAt: options.dispensedAt,
        status: options.dispensedAt ? 'Dispensada' : 'Vigente',
        tratamientoProlongado: options.months,
        treatmentGroupId: options.groupId,
        supplies: [{
            supply: {
                name,
                firstPresentation: 'Caja x 10',
                presentacion: 'Caja x 10',
                code: { source: 'ALFABETA', value: `00${index}` },
                precio: 1000,
            },
            quantity: 1,
            indication: 'Cada 12 horas',
            description: 'Con alimentos',
            duplicate: options.duplicate ?? false,
            triplicate: options.triplicate ?? false,
        }],
    } as unknown as Prescriptions;
}

function makeDraftMedication(index: number, overrides: Partial<MedicationItem> = {}): MedicationItem {
    return {
        supply: {
            nombre: `Medicamento ${index}`,
            presentacion: 'Caja x 10',
        },
        quantity: 1,
        packageQuantity: 1,
        diagnostic: 'Lumbalgia',
        indication: '1 cápsula cada 12 horas.',
        duplicate: false,
        triplicate: false,
        serie: '',
        numero: '',
        ...overrides,
    } as unknown as MedicationItem;
}

describe('DocumentTabsComponent · Historial de recetas', () => {
    let fixture: ComponentFixture<DocumentTabsComponent>;
    let component: DocumentTabsComponent;
    let historyService: jasmine.SpyObj<DocumentHistoryService>;
    let draftService: {
        snapshot: { type: string };
        setType: jasmine.Spy;
        setRecentDocuments: jasmine.Spy;
        updateMedication: jasmine.Spy;
    };
    let authService: { getLoggedUserId: jasmine.Spy };

    const emptyResponse: RecentDocumentsResponse = { prescriptions: [], certificates: [], practices: [] };

    const panels = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('.rx-history-panel'));
    const firstPanel = (): HTMLElement => panels()[0];

    function loadPrescriptions(prescriptions: Prescriptions[]): void {
        historyService.getRecentDocuments.and.returnValue(of({
            prescriptions,
            certificates: [],
            practices: [],
        }));
        component.patient = { dni: '30123456' } as Patient;
        component.ngOnChanges({ patient: new SimpleChange(null, component.patient, true) });
        fixture.detectChanges();
    }

    beforeEach(async () => {
        historyService = jasmine.createSpyObj<DocumentHistoryService>('DocumentHistoryService', ['getRecentDocuments']);
        historyService.getRecentDocuments.and.returnValue(of(emptyResponse));

        draftService = {
            snapshot: { type: 'prescription' },
            setType: jasmine.createSpy('setType'),
            setRecentDocuments: jasmine.createSpy('setRecentDocuments'),
            updateMedication: jasmine.createSpy('updateMedication'),
        };
        authService = { getLoggedUserId: jasmine.createSpy('getLoggedUserId').and.returnValue('user-1') };

        await TestBed.configureTestingModule({
            declarations: [DocumentTabsComponent],
            imports: [
                CommonModule,
                MatExpansionModule,
                MatButtonModule,
                MatIconModule,
                UiBadgeChipComponent,
                UiCardComponent,
                UiDraftTagComponent,
                UiEmptyStateComponent,
            ],
            providers: [
                { provide: DocumentHistoryService, useValue: historyService },
                { provide: PrescriptionDraftService, useValue: draftService },
                { provide: AuthService, useValue: authService },
            ],
        }).compileComponents();

        document.body.classList.add('mat-typography');
        fixture = TestBed.createComponent(DocumentTabsComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        document.body.classList.remove('mat-typography');
    });

    const visibleTitles = (): Array<string | undefined> => Array.from(
        fixture.nativeElement.querySelectorAll('.rx-history-item-title'),
    ).map((title) => (title as HTMLElement).textContent?.trim());

    const expandButton = (): HTMLButtonElement | null => fixture.nativeElement.querySelector('.rx-history-expand-btn');

    it('muestra los últimos 5 movimientos y permite expandir y colapsar con el mismo botón', () => {
        loadPrescriptions(Array.from({ length: 12 }, (_, i) => makePrescription(i + 1)));

        expect(component.prescriptionEntries.length).toBe(12);
        expect(component.visiblePrescriptionEntries.length).toBe(10);
        expect(panels().length).toBe(5);
        expect(visibleTitles()).toEqual([
            'Medicamento 12',
            'Medicamento 11',
            'Medicamento 10',
            'Medicamento 9',
            'Medicamento 8',
        ]);

        const toggle = expandButton() as HTMLButtonElement;
        expect(toggle).toBeTruthy();
        expect(toggle.getAttribute('aria-label')).toBe('Mostrar más recetas');
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        expect(toggle.getAttribute('aria-controls')).toBe('rxHistoryAccordion');

        toggle.focus();
        toggle.click();
        fixture.detectChanges();

        expect(panels().length).toBe(10);
        expect(visibleTitles()).toEqual([
            'Medicamento 12',
            'Medicamento 11',
            'Medicamento 10',
            'Medicamento 9',
            'Medicamento 8',
            'Medicamento 7',
            'Medicamento 6',
            'Medicamento 5',
            'Medicamento 4',
            'Medicamento 3',
        ]);
        expect(expandButton()).toBe(toggle);
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(toggle.getAttribute('aria-label')).toBe('Colapsar historial');
        expect(toggle.classList).toContain('is-expanded');
        expect(document.activeElement).toBe(toggle);

        toggle.click();
        fixture.detectChanges();

        expect(panels().length).toBe(5);
        expect(component.historyExpanded).toBe(false);
        expect(expandButton()).toBe(toggle);
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        expect(toggle.getAttribute('aria-label')).toBe('Mostrar más recetas');
        expect(toggle.classList).not.toContain('is-expanded');
    });

    it('expande los movimientos restantes cuando hay menos de 10 y más de 5 y luego colapsa', () => {
        loadPrescriptions(Array.from({ length: 8 }, (_, i) => makePrescription(i + 1)));

        expect(component.prescriptionEntries.length).toBe(8);
        expect(panels().length).toBe(5);

        const toggle = expandButton() as HTMLButtonElement;
        toggle.click();
        fixture.detectChanges();

        expect(panels().length).toBe(8);
        expect(expandButton()).toBe(toggle);
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(toggle.getAttribute('aria-label')).toBe('Colapsar historial');

        toggle.click();
        fixture.detectChanges();

        expect(panels().length).toBe(5);
        expect(expandButton()).toBe(toggle);
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
    });

    it('no muestra el botón de expandir cuando hay 5 movimientos o menos', () => {
        loadPrescriptions(Array.from({ length: 5 }, (_, i) => makePrescription(i + 1)));

        expect(panels().length).toBe(5);
        expect(expandButton()).toBeNull();
    });

    it('al colapsar cierra el detalle de un movimiento que queda oculto', async () => {
        loadPrescriptions(Array.from({ length: 12 }, (_, i) => makePrescription(i + 1)));

        (expandButton() as HTMLButtonElement).click();
        fixture.detectChanges();

        const sixthPanel = panels()[5];
        (sixthPanel.querySelector('.rx-history-panel-header') as HTMLElement).click();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(component.expandedEntryKey).toBeTruthy();

        (expandButton() as HTMLButtonElement).click();
        fixture.detectChanges();

        expect(panels().length).toBe(5);
        expect(component.expandedEntryKey).toBeNull();
    });

    it('no muestra ícono en la cabecera del historial', () => {
        expect(fixture.nativeElement.querySelector('.rx-history-empty .rx-history-heading ui-icon')).toBeNull();

        loadPrescriptions([makePrescription(1)]);

        expect(fixture.nativeElement.querySelector('.rx-history-heading ui-icon')).toBeNull();
        expect(fixture.nativeElement.querySelector('.rx-history-heading')?.textContent).toContain('Historial de recetas');
    });

    it('pinta el separador inferior con secondary cuando el ítem está abierto', () => {
        loadPrescriptions([makePrescription(1), makePrescription(2)]);
        const last = panels()[1];

        expect(getComputedStyle(last).borderBottomColor).not.toBe('rgb(61, 47, 236)');

        (last.querySelector('.rx-history-panel-header') as HTMLElement).click();
        fixture.detectChanges();

        expect(last.classList).toContain('mat-expanded');
        expect(getComputedStyle(last).borderBottomColor).toBe('rgb(61, 47, 236)');
    });

    it('aplica radio solo a las esquinas exteriores de la primera y la última fila', () => {
        const rowRadius = (panel: HTMLElement) => {
            const row = panel.querySelector('.rx-history-row') as HTMLElement;
            const style = getComputedStyle(row);
            return {
                topLeft: style.borderTopLeftRadius,
                topRight: style.borderTopRightRadius,
                bottomLeft: style.borderBottomLeftRadius,
                bottomRight: style.borderBottomRightRadius,
            };
        };

        loadPrescriptions([makePrescription(1), makePrescription(2), makePrescription(3)]);
        const [first, middle, last] = panels();

        expect(rowRadius(first)).toEqual({ topLeft: '8px', topRight: '8px', bottomLeft: '0px', bottomRight: '0px' });
        expect(rowRadius(middle)).toEqual({ topLeft: '0px', topRight: '0px', bottomLeft: '0px', bottomRight: '0px' });
        expect(rowRadius(last)).toEqual({ topLeft: '0px', topRight: '0px', bottomLeft: '8px', bottomRight: '8px' });

        loadPrescriptions([makePrescription(1)]);
        expect(rowRadius(panels()[0])).toEqual({ topLeft: '8px', topRight: '8px', bottomLeft: '8px', bottomRight: '8px' });
    });

    it('marca Última solo en la primera fila visible', () => {
        loadPrescriptions(Array.from({ length: 12 }, (_, i) => makePrescription(i + 1)));

        const firstRowBadges = Array.from(firstPanel().querySelectorAll('.rx-history-meta ui-badge-chip'))
            .map((chip) => (chip as HTMLElement).textContent?.trim());
        expect(firstRowBadges.filter((label) => label === 'Última').length).toBe(1);

        const otherRows = panels().slice(1);
        otherRows.forEach((panel) => {
            const labels = Array.from(panel.querySelectorAll('.rx-history-meta ui-badge-chip'))
                .map((chip) => (chip as HTMLElement).textContent?.trim());
            expect(labels).not.toContain('Última');
        });
    });

    it('muestra la fecha primero y badges ghost con dot como en Receta en construcción', () => {
        const oldest = makePrescription(1, {
            name: 'Actron',
            months: 3,
            groupId: 'group-1',
            triplicate: true,
            dispensedAt: new Date(2026, 0, 2),
        });
        const latest = makePrescription(10, {
            name: 'Actron',
            months: 3,
            groupId: 'group-1',
            triplicate: true,
        });
        loadPrescriptions([oldest, latest]);

        const meta = firstPanel().querySelector('.rx-history-meta') as HTMLElement;
        expect(meta.firstElementChild?.tagName).toBe('SMALL');
        expect(meta.firstElementChild?.classList).toContain('rx-history-date');

        const metaChips = Array.from(meta.querySelectorAll('ui-badge-chip'));
        expect(metaChips.map((chip) => chip.textContent?.trim())).toEqual([
            'Última',
            'Triplicado',
            'Tratamiento 3 meses',
        ]);
        expect(metaChips.length).toBe(3);
        metaChips.forEach((chip) => {
            expect(chip.querySelector('.badge-dot')).toBeTruthy();
            expect(chip.querySelector('mat-chip')?.classList).toContain('ghost');
        });
        expect(metaChips[0].querySelector('mat-chip')?.classList).not.toContain('info');
        expect(metaChips[1].querySelector('mat-chip')?.classList).toContain('error');
        expect(metaChips[2].querySelector('mat-chip')?.classList).toContain('info');

        const treatmentChips = Array.from(firstPanel().querySelectorAll('.rx-history-treatment-status ui-badge-chip'));
        expect(treatmentChips.map((chip) => chip.textContent?.trim())).toEqual(['Dispensada', 'Vigente']);
        treatmentChips.forEach((chip) => {
            expect(chip.querySelector('.badge-dot')).toBeTruthy();
            expect(chip.querySelector('mat-chip')?.classList).toContain('ghost');
        });
    });

    it('muestra Duplicado como badge ghost con dot', () => {
        loadPrescriptions([makePrescription(1, { duplicate: true })]);

        const chips = Array.from(firstPanel().querySelectorAll('.rx-history-meta ui-badge-chip'));
        expect(chips.map((chip) => chip.textContent?.trim())).toEqual(['Última', 'Duplicado']);
        chips.forEach((chip) => {
            expect(chip.querySelector('.badge-dot')).toBeTruthy();
            expect(chip.querySelector('mat-chip')?.classList).toContain('ghost');
        });
        expect(chips[1].querySelector('mat-chip')?.classList).toContain('warning');
    });

    it('no muestra Ver todo en la cabecera del historial de recetas', () => {
        loadPrescriptions(Array.from({ length: 12 }, (_, i) => makePrescription(i + 1)));

        expect(fixture.nativeElement.querySelector('.rx-history-view-all')).toBeNull();
        expect(fixture.nativeElement.querySelector('.rx-history-head')?.textContent).not.toContain('Ver todo');
    });

    it('reutiliza una receta sin expandir la fila', () => {
        const latest = makePrescription(12, { name: 'Actron', triplicate: true });
        loadPrescriptions([makePrescription(1), latest]);
        const emitSpy = spyOn(component.duplicateDocument, 'emit');

        const reuseButton = firstPanel().querySelector('.rx-reuse-btn') as HTMLButtonElement;
        reuseButton.click();
        fixture.detectChanges();

        expect(emitSpy).toHaveBeenCalledWith({ type: 'prescription', document: component.visiblePrescriptionEntries[0].base });
        expect(firstPanel().classList).not.toContain('mat-expanded');
    });

    it('no expande la fila al presionar Enter sobre Reutilizar', () => {
        loadPrescriptions([makePrescription(1), makePrescription(2)]);
        const reuseButton = firstPanel().querySelector('.rx-reuse-btn') as HTMLButtonElement;

        reuseButton.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Enter',
            keyCode: 13,
            bubbles: true,
            cancelable: true,
        }));
        fixture.detectChanges();

        expect(firstPanel().classList).not.toContain('mat-expanded');
    });

    it('muestra el detalle y las recetas del tratamiento con la fecha más reciente', async () => {
        const oldest = makePrescription(1, {
            name: 'Actron',
            months: 3,
            groupId: 'group-1',
            dispensedAt: new Date(2026, 0, 2),
        });
        const latest = makePrescription(10, { name: 'Actron', months: 3, groupId: 'group-1' });
        loadPrescriptions([oldest, latest]);

        expect(component.visiblePrescriptionEntries.length).toBe(1);
        const entry = component.visiblePrescriptionEntries[0];
        expect(component.getEntryDisplayDate(entry).getTime()).toBe(latest.date.getTime());

        const header = firstPanel().querySelector('.rx-history-panel-header') as HTMLElement;
        header.click();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        expect(firstPanel().classList).toContain('mat-expanded');
        const detail = firstPanel().querySelector('.rx-history-detail') as HTMLElement;
        expect(detail.textContent).toContain('Presentación');
        expect(detail.textContent).toContain('Diagnóstico');
        expect(detail.textContent).toContain('Cada 12 horas');
        expect(detail.textContent).toContain('Dispensada el');

        const treatmentRows = firstPanel().querySelectorAll('.rx-history-treatment-row');
        expect(treatmentRows.length).toBe(2);
    });

    it('muestra el estado vacío cuando no hay recetas previas', () => {
        const emptyState = fixture.nativeElement.querySelector('.rx-history-empty') as HTMLElement;

        expect(emptyState).toBeTruthy();
        expect(emptyState.textContent).toContain('No hay recetas previas para este paciente');
        expect(fixture.nativeElement.querySelector('.rx-history-accordion')).toBeNull();
    });

    it('muestra la hoja foco vacía con pulso de borrador y leyenda', () => {
        const focus = fixture.nativeElement.querySelector('.rx-draft-focus') as HTMLElement;
        const outerCard = focus.querySelector('.ui-card') as HTMLElement;
        const sheetCard = focus.querySelector('.rx-draft-sheet .ui-card') as HTMLElement;
        const title = focus.querySelector('.rx-draft-title') as HTMLElement;
        const tag = focus.querySelector('ui-draft-tag .draft-tag') as HTMLElement;
        const pulseDot = focus.querySelector('ui-draft-tag .draft-tag-pulse') as HTMLElement;
        const emptyState = focus.querySelector('ui-empty-state') as HTMLElement;

        expect(title.textContent?.trim()).toBe('Receta en construcción');
        expect(getComputedStyle(title).fontSize).toBe('14px');
        expect(getComputedStyle(title.querySelector('strong') as HTMLElement).fontWeight).toBe('600');
        expect(outerCard.classList).toContain('secondary');
        expect(outerCard.classList).toContain('stretch');
        expect(sheetCard.classList).toContain('flush');
        expect(getComputedStyle(sheetCard).backgroundColor).toBe('rgb(255, 255, 255)');
        expect(getComputedStyle(sheetCard).backgroundImage).toBe('none');
        expect(focus.querySelector('.rx-draft-legend')?.textContent).toContain('Editá cantidades o quitá medicamentos antes de emitir.');
        expect(tag.classList).toContain('pill');
        expect(tag.textContent).toContain('Borrador');
        expect(getComputedStyle(pulseDot).animationName).toContain('draft-tag-pill-pulse');
        expect(emptyState.textContent).toContain('La hoja todavía está vacía');

        const addButton = focus.querySelector('.rx-draft-add-wrap button') as HTMLButtonElement;
        expect(addButton.classList).toContain('block');
        expect(addButton.classList).toContain('mat-mdc-outlined-button');
        expect(addButton.classList).not.toContain('rx-draft-add-row');

        const emitSpy = spyOn(component.createDocument, 'emit');
        addButton.click();
        expect(emitSpy).toHaveBeenCalledWith('prescription');
    });

    it('muestra los badges del borrador en una fila propia debajo del nombre y antes de la presentación', () => {
        component.draftMedications = [
            makeDraftMedication(1, { duplicate: true, triplicate: true, tratamientoProlongado: 12 }),
        ];
        fixture.detectChanges();

        const item = fixture.nativeElement.querySelector('.rx-draft-item') as HTMLElement;
        const main = item.querySelector('.rx-draft-item-main') as HTMLElement;
        const name = item.querySelector('.rx-draft-item-name') as HTMLElement;
        const badges = item.querySelector('.rx-draft-item-badges') as HTMLElement;
        const sub = item.querySelector('.rx-draft-item-sub') as HTMLElement;

        expect(badges.classList).toContain('chip-row');
        expect(Array.from(main.children).slice(0, 3)).toEqual([name, badges, sub]);
        expect(Array.from(badges.querySelectorAll('ui-badge-chip')).map((chip) => chip.textContent?.trim()))
            .toEqual(['Duplicado', 'Triplicado', 'Tratamiento 12 meses']);
        expect(badges.getBoundingClientRect().top).toBeGreaterThanOrEqual(name.getBoundingClientRect().bottom - 1);
        expect(sub.getBoundingClientRect().top).toBeGreaterThanOrEqual(badges.getBoundingClientRect().bottom - 1);
    });

    it('no renderiza la fila de badges del borrador cuando el medicamento no tiene ninguno', () => {
        component.draftMedications = [makeDraftMedication(1)];
        fixture.detectChanges();

        const item = fixture.nativeElement.querySelector('.rx-draft-item') as HTMLElement;
        expect(item.querySelector('.rx-draft-item-badges')).toBeNull();
    });

    it('muestra la obra social debajo de diagnóstico e indicaciones en la info del medicamento del borrador', () => {
        component.patient = { dni: '30123456', obraSocial: { nombre: 'OSDE' } } as Patient;
        component.draftMedications = [
            makeDraftMedication(1),
            makeDraftMedication(2, { obraSocial: { nombre: 'Swiss Medical' } }),
        ];
        fixture.detectChanges();

        const items = Array.from(fixture.nativeElement.querySelectorAll('.rx-draft-item')) as HTMLElement[];
        const firstFacts = Array.from(items[0].querySelectorAll('.rx-draft-fact')) as HTMLElement[];
        expect(firstFacts.map((fact) => fact.querySelector('.rx-draft-fact-k')?.textContent?.trim()))
            .toEqual(['Diagnóstico', 'Indicaciones', 'Obra social']);
        expect(firstFacts[2].querySelector('.rx-draft-fact-v')?.textContent?.trim()).toBe('Osde');
        expect(firstFacts[2].getBoundingClientRect().top)
            .toBeGreaterThanOrEqual(firstFacts[1].getBoundingClientRect().bottom - 1);

        const secondFacts = Array.from(items[1].querySelectorAll('.rx-draft-fact')) as HTMLElement[];
        expect(secondFacts[2].querySelector('.rx-draft-fact-v')?.textContent?.trim()).toBe('Swiss Medical');
    });

    it('muestra la obra social del paciente aunque el medicamento no tenga diagnóstico ni indicaciones', () => {
        component.patient = { dni: '30123456', obraSocial: { nombre: 'OSDE' } } as Patient;
        component.draftMedications = [makeDraftMedication(1, { diagnostic: '', indication: '' })];
        fixture.detectChanges();

        const labels = Array.from(fixture.nativeElement.querySelectorAll('.rx-draft-fact-k'))
            .map((label) => (label as HTMLElement).textContent?.trim());
        expect(labels).toEqual(['Obra social']);
    });

    it('no muestra Obra social cuando ni el paciente ni el medicamento tienen obra social', () => {
        component.patient = { dni: '30123456', obraSocial: { nombre: '   ' } } as Patient;
        component.draftMedications = [makeDraftMedication(1)];
        fixture.detectChanges();

        const labels = Array.from(fixture.nativeElement.querySelectorAll('.rx-draft-fact-k'))
            .map((label) => (label as HTMLElement).textContent?.trim());
        expect(labels).toEqual(['Diagnóstico', 'Indicaciones']);
    });

    it('limpia espacios y capitaliza la presentación del borrador, y oculta el subtítulo si queda vacío', () => {
        component.draftMedications = [
            makeDraftMedication(1, {
                supply: { nombre: 'Ibuprofeno', presentacion: '  comprimidos recubiertos  ' } as MedicationItem['supply'],
            }),
            makeDraftMedication(2, {
                supply: { nombre: 'Paracetamol', presentacion: '   ' } as MedicationItem['supply'],
            }),
            makeDraftMedication(3, {
                type: 'magistral',
                magistral: { nombre: 'Fórmula magistral' },
                supply: undefined,
            }),
        ];
        fixture.detectChanges();

        const items = Array.from(fixture.nativeElement.querySelectorAll('.rx-draft-item')) as HTMLElement[];
        const subs = Array.from(fixture.nativeElement.querySelectorAll('.rx-draft-item-sub')) as HTMLElement[];
        expect(subs.map((sub) => sub.textContent)).toEqual(['Comprimidos recubiertos', 'Magistral']);
        expect(items[1].querySelector('.rx-draft-item-sub')).toBeNull();
    });

    it('recorta diagnóstico e indicaciones a 3 líneas sin aplicar el recorte a obra social', () => {
        component.patient = { dni: '30123456', obraSocial: { nombre: 'OSDE' } } as Patient;
        const longText = 'Indicación extensa con múltiples detalles clínicos para verificar el recorte visual. '.repeat(6);
        component.draftMedications = [makeDraftMedication(1, { diagnostic: longText, indication: longText })];
        fixture.detectChanges();

        const item = fixture.nativeElement.querySelector('.rx-draft-item') as HTMLElement;
        item.style.width = '320px';
        fixture.detectChanges();

        const values = Array.from(item.querySelectorAll('.rx-draft-fact-v')) as HTMLElement[];
        expect(values.length).toBe(3);

        [values[0], values[1]].forEach((value) => {
            expect(value.classList).toContain('rx-draft-fact-v--clamp');
            const style = getComputedStyle(value);
            expect(style.getPropertyValue('-webkit-line-clamp')).toBe('3');
            expect(style.overflow).toBe('hidden');
            expect(value.scrollHeight).toBeGreaterThan(value.clientHeight);
        });
        expect(values[2].classList).not.toContain('rx-draft-fact-v--clamp');
    });

    it('renderiza los medicamentos del borrador como hoja con controles debajo en una fila', () => {
        component.draftMedications = [
            makeDraftMedication(1, { triplicate: true, tratamientoProlongado: 12 }),
            makeDraftMedication(2, {
                quantity: 2,
                duplicate: true,
                diagnostic: 'Lumbalgia mecánica de larga evolución',
                indication: '1 comprimido cada 8 horas, durante 5 días. Suspender si aparecen molestias gástricas; consultar si el dolor persiste después de las 72 horas.',
            }),
        ];
        fixture.detectChanges();

        const focus = fixture.nativeElement.querySelector('.rx-draft-focus') as HTMLElement;
        const items = Array.from(focus.querySelectorAll('.rx-draft-item')) as HTMLElement[];
        expect(items.length).toBe(2);

        const numbers = Array.from(focus.querySelectorAll('.rx-draft-num')).map((num) => num.textContent?.trim());
        expect(numbers).toEqual(['01', '02']);
        const firstNumber = focus.querySelector('.rx-draft-num') as HTMLElement;
        expect(getComputedStyle(firstNumber).color).toBe('rgb(61, 47, 236)');
        expect(getComputedStyle(firstNumber).backgroundColor).toBe('rgba(0, 0, 0, 0)');

        items.forEach((item) => {
            const facts = Array.from(item.querySelectorAll('.rx-draft-fact')) as HTMLElement[];
            expect(facts.length).toBe(2);
            expect(facts[1].getBoundingClientRect().top).toBeGreaterThanOrEqual(facts[0].getBoundingClientRect().bottom - 1);
            expect(item.querySelectorAll('.rx-draft-fact-k')[0].textContent?.trim()).toBe('Diagnóstico');
            expect(item.querySelectorAll('.rx-draft-fact-k')[1].textContent?.trim()).toBe('Indicaciones');
            const factValues = Array.from(item.querySelectorAll('.rx-draft-fact-v')) as HTMLElement[];
            expect(Math.abs(factValues[0].getBoundingClientRect().left - factValues[1].getBoundingClientRect().left)).toBeLessThan(1);

            const controls = item.querySelector('.rx-draft-controls') as HTMLElement;
            expect(controls.children.length).toBe(2);
            const stepper = controls.querySelector('.qty') as HTMLElement;
            const actions = controls.querySelector('.rx-draft-actions') as HTMLElement;
            const stepperRect = stepper.getBoundingClientRect();
            const actionsRect = actions.getBoundingClientRect();
            expect(stepperRect.left).toBeLessThan(actionsRect.left);
            expect(Math.abs((stepperRect.top + stepperRect.bottom) / 2 - (actionsRect.top + actionsRect.bottom) / 2)).toBeLessThan(2);
        });

        expect(focus.querySelector('.rx-draft-foot')?.textContent).toContain('3 unidades');

        const editSpy = spyOn(component.editMedication, 'emit');
        const removeSpy = spyOn(component.removeMedication, 'emit');
        (items[0].querySelector('[aria-label="Editar medicamento"]') as HTMLButtonElement).click();
        (items[1].querySelector('[aria-label="Quitar medicamento"]') as HTMLButtonElement).click();
        expect(editSpy).toHaveBeenCalledWith(0);
        expect(removeSpy).toHaveBeenCalledWith(1);

        const decrement = items[1].querySelector('.qty-btn') as HTMLButtonElement;
        decrement.click();
        expect(draftService.updateMedication).toHaveBeenCalledWith(1, { quantity: 1 });

        const addRow = focus.querySelector('.rx-draft-add-wrap button') as HTMLButtonElement;
        const createSpy = spyOn(component.createDocument, 'emit');
        addRow.click();
        expect(createSpy).toHaveBeenCalledWith('prescription');
    });
});
