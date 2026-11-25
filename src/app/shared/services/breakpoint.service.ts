import { Injectable } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

const MOBILE_MAX_WIDTH = 768;
const COMPACT_MAX_WIDTH = 1199;

const MOBILE_BREAKPOINT = `(max-width: ${MOBILE_MAX_WIDTH}px)`;
const COMPACT_BREAKPOINT = `(min-width: ${MOBILE_MAX_WIDTH + 1}px) and (max-width: ${COMPACT_MAX_WIDTH}px)`;

@Injectable({ providedIn: 'root' })
export class BreakpointService {
    isMobile$: Observable<boolean>;
    isCompact$: Observable<boolean>;

    constructor(private breakpointObserver: BreakpointObserver) {
        this.isMobile$ = this.breakpointObserver.observe(MOBILE_BREAKPOINT).pipe(
            map(state => state.matches)
        );
        this.isCompact$ = this.breakpointObserver.observe(COMPACT_BREAKPOINT).pipe(
            map(state => state.matches)
        );
    }

    isMobile(): boolean {
        return window.innerWidth <= MOBILE_MAX_WIDTH;
    }

    isCompact(): boolean {
        return window.innerWidth > MOBILE_MAX_WIDTH && window.innerWidth <= COMPACT_MAX_WIDTH;
    }
}
