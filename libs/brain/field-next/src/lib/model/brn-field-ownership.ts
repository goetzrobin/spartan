import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnFieldActive, BrnFieldContext } from './brn-field-model';
import { brnFieldValidatesOnChange } from './brn-field-trigger';

type Active = BrnFieldActive<unknown>;

export type BrnFieldValidationOwner =
	{ readonly kind: 'native' } | { readonly kind: 'forms' } | { readonly kind: 'none' };

export type BrnFieldChangeTiming =
	| { readonly kind: 'debounce'; readonly duration: BrnMs }
	| { readonly kind: 'commit-now' }
	| { readonly kind: 'revalidate' };

const EMPTY = '';

export function brnFieldValidationOwner(state: Active, context: BrnFieldContext): BrnFieldValidationOwner {
	switch (state.source.kind) {
		case 'forms': {
			return { kind: 'forms' };
		}
		case 'native': {
			switch (context.native) {
				case 'validated': {
					return { kind: 'native' };
				}
				case 'ignored': {
					return { kind: 'none' };
				}
			}
		}
	}
}

export function brnFieldChangeTiming(state: Active, value: unknown, context: BrnFieldContext): BrnFieldChangeTiming {
	if (!brnFieldValidatesOnChange(state, context)) return { kind: 'revalidate' };
	const duration = state.debounceInput ?? context.debounce;
	if (value === EMPTY || duration <= 0) return { kind: 'commit-now' };
	return brnFieldValidationOwner(state, context).kind === 'native'
		? { kind: 'debounce', duration }
		: { kind: 'commit-now' };
}
