import { InjectionToken, type ValueProvider, inject } from '@angular/core';
import { buttonVariants } from '@spartan-ng/helm/button';
import { cva } from 'class-variance-authority';

export type HlmComboboxBox = 'input-group' | 'chips' | 'none';

const HLM_COMBOBOX_BOX = new InjectionToken<HlmComboboxBox>('HlmComboboxBox');

export function provideHlmComboboxBox(box: HlmComboboxBox): ValueProvider {
	return { provide: HLM_COMBOBOX_BOX, useValue: box };
}

/** Whether the nearest box around the part is an input group, which gives the part its look. */
export function injectHlmComboboxInInputGroup(): boolean {
	return inject(HLM_COMBOBOX_BOX, { optional: true }) === 'input-group';
}

const inputGroupButton = cva('spartan-input-group-button flex items-center shadow-none', {
	variants: { size: { 'icon-xs': 'spartan-input-group-button-size-icon-xs' } },
	defaultVariants: { size: 'icon-xs' },
});

export function hlmComboboxInputGroupButton(): string[] {
	return [buttonVariants({ variant: 'ghost' }), inputGroupButton()];
}
