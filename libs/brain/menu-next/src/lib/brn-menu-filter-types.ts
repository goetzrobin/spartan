import type { BrnFilterFn, BrnFilterValueChangeReason } from '@spartan-ng/brain/core';

export type BrnMenuFilterFn = BrnFilterFn;

export type BrnMenuAutoHighlight = boolean | 'always';

export interface BrnMenuFilterChangeDetails {
	readonly value: string;
	readonly reason: BrnFilterValueChangeReason;
	cancel(): void;
}

export interface BrnMenuInputRef {
	readonly element: HTMLElement;
	focus(): void;
	press(event: KeyboardEvent): void;
	write(value: string): void;
}

export function brnMenuAutoHighlightInput(value: unknown): BrnMenuAutoHighlight {
	if (value === 'always') return value;
	return value === true || value === '' || value === 'true';
}
