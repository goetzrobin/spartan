import { InjectionToken } from '@angular/core';
import type { BrnMenuFilter } from './brn-menu-filter';

/** Provided by `brnMenuFilter` on the element of the menu whose items it filters. */
export const BRN_MENU_FILTER = new InjectionToken<BrnMenuFilter>('BrnMenuFilter');
