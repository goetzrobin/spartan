import type { BrnFilterValueChangeReason } from '@spartan-ng/brain/core';
import type { BrnMenuKeyFrom } from './model/brn-menu-context';

export type BrnMenuFilterFn = (itemText: string, query: string) => boolean;

export type BrnMenuAutoHighlight = boolean | 'always';

export interface BrnMenuFilterChangeDetails {
	readonly value: string;
	readonly reason: BrnFilterValueChangeReason;
	cancel(): void;
}

export interface BrnMenuInputRef {
	readonly element: HTMLElement;
	focus(): void;
	focused(): boolean;
	press(event: KeyboardEvent, from: Exclude<BrnMenuKeyFrom, 'input'>): void;
	write(value: string): void;
}

export function brnMenuAutoHighlightInput(value: unknown): BrnMenuAutoHighlight {
	if (value === 'always') return value;
	return value === true || value === '' || value === 'true';
}
