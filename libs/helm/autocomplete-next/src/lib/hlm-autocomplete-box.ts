import { InjectionToken, type ValueProvider, inject } from '@angular/core';

export type HlmAutocompleteBox = 'input-group' | 'popup';

const HLM_AUTOCOMPLETE_BOX = new InjectionToken<HlmAutocompleteBox>('HlmAutocompleteBox');

export function provideHlmAutocompleteBox(box: HlmAutocompleteBox): ValueProvider {
	return { provide: HLM_AUTOCOMPLETE_BOX, useValue: box };
}

/** Whether the nearest box around the input is an input group, which then shows the focus for it. */
export function injectHlmAutocompleteInInputGroup(): boolean {
	return inject(HLM_AUTOCOMPLETE_BOX, { optional: true }) === 'input-group';
}
