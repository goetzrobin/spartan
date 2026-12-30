import { InjectionToken } from '@angular/core';
import type { BrnSelectFilterProvider } from './brn-select-filter-provider';

export const BRN_SELECT_FILTER = new InjectionToken<BrnSelectFilterProvider | null>('BrnSelectFilterProvider');
