import { Component, Input, HostBinding, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { HeaderComponent } from '@shared/layouts/header/header.component';
import { SidebarComponent, SidebarItem } from '../sidebar/sidebar.component';
import { FooterComponent } from '@shared/layouts/footer/footer.component';
import { BreakpointService } from '@shared/services/breakpoint.service';

@Component({
    selector: 'app-canvas',
    templateUrl: './canvas.component.html',
    styleUrls: ['./canvas.component.sass'],
    standalone: true,
    imports: [
        CommonModule,
        MatCardModule,
        HeaderComponent,
        SidebarComponent,
        FooterComponent
    ]
})
export class CanvasComponent implements OnInit, OnDestroy {
    @Input() showHeader = true;
    @Input() showSidebar = false;
    @Input() showFooter = true;
    @Input() sidebarItems: SidebarItem[] = [];
    @Input() adjustContent = false;
    @Input() noCard = false;
    @Input() flush = false;
    @Input() pageTitle = '';
    @Input() pageSubtitle = '';

    sidebarCollapsed = false;
    sidebarOpen = false;
    isMobile = false;

    private isCompact = false;
    private manualCollapsed = false;
    private compactCollapsed = true;
    private readonly destroy$ = new Subject<void>();
    private readonly SIDEBAR_STORAGE_KEY = 'sidebar_collapsed';

    constructor(private breakpointService: BreakpointService) { }

    ngOnInit(): void {
        this.manualCollapsed = this.loadSidebarPreference();
        this.isMobile = this.breakpointService.isMobile();
        this.isCompact = this.breakpointService.isCompact();
        this.sidebarCollapsed = this.isCompact ? true : this.manualCollapsed;

        this.breakpointService.isMobile$
            .pipe(takeUntil(this.destroy$))
            .subscribe(isMobile => {
                this.isMobile = isMobile;
                if (!isMobile) {
                    this.sidebarOpen = false;
                }
            });

        this.breakpointService.isCompact$
            .pipe(takeUntil(this.destroy$))
            .subscribe(isCompact => {
                if (isCompact === this.isCompact) {
                    return;
                }

                const wasCompact = this.isCompact;
                this.isCompact = isCompact;

                if (isCompact) {
                    this.compactCollapsed = true;
                    this.sidebarCollapsed = true;
                } else if (wasCompact) {
                    this.sidebarCollapsed = this.manualCollapsed;
                }
            });
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    @HostBinding('class.has-header') get hasHeader() {
        return this.showHeader;
    }

    @HostBinding('class.has-sidebar') get hasSidebar() {
        return this.showSidebar;
    }

    @HostBinding('class.sidebar-collapsed') get isSidebarCollapsed() {
        return this.sidebarCollapsed;
    }

    toggleSidebar(): void {
        if (this.isMobile) {
            this.sidebarOpen = !this.sidebarOpen;
            return;
        }

        const nextCollapsed = !this.sidebarCollapsed;
        this.sidebarCollapsed = nextCollapsed;
        this.manualCollapsed = nextCollapsed;
        if (this.isCompact) {
            this.compactCollapsed = nextCollapsed;
        }
        this.saveSidebarPreference();
    }

    private loadSidebarPreference(): boolean {
        try {
            return localStorage.getItem(this.SIDEBAR_STORAGE_KEY) === 'true';
        } catch {
            return false;
        }
    }

    private saveSidebarPreference(): void {
        try {
            if (this.manualCollapsed) {
                localStorage.setItem(this.SIDEBAR_STORAGE_KEY, 'true');
            } else {
                localStorage.removeItem(this.SIDEBAR_STORAGE_KEY);
            }
        } catch {
            // localStorage puede no estar disponible; el estado sigue en memoria.
        }
    }
}
