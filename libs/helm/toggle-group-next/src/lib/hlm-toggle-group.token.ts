import { type ExistingProvider, inject, InjectionToken, type Type } from '@angular/core';
import type { HlmToggleGroup } from './hlm-toggle-group';

export const HLM_TOGGLE_GROUP = new InjectionToken<HlmToggleGroup>('HLM_TOGGLE_GROUP');

export function injectHlmToggleGroup(): HlmToggleGroup {
	return inject(HLM_TOGGLE_GROUP);
}

export function provideHlmToggleGroup(toggleGroup: Type<HlmToggleGroup>): ExistingProvider {
	return { provide: HLM_TOGGLE_GROUP, useExisting: toggleGroup };
}
