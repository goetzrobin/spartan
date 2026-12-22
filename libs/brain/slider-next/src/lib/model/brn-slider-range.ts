import {
	brnSliderRangeModeOf,
	type BrnSliderContact,
	type BrnSliderContext,
	type BrnSliderThumbEntry,
} from './brn-slider-model';
import { brnSliderClamp, brnSliderFixed } from './brn-slider-numbers';

export type BrnSliderHold = 'thumb' | 'range' | 'nothing';

export function brnSliderSomeDisabled(thumbs: readonly BrnSliderThumbEntry[]): boolean {
	return thumbs.some((thumb) => thumb.disabled);
}

function rangeHold(thumbs: readonly BrnSliderThumbEntry[]): BrnSliderHold {
	return brnSliderSomeDisabled(thumbs) ? 'nothing' : 'range';
}

function heldFreely(contact: BrnSliderContact): BrnSliderHold {
	return contact.on.kind === 'disabled-thumb' ? 'nothing' : 'thumb';
}

export function brnSliderHoldOf(
	thumbs: readonly BrnSliderThumbEntry[],
	contact: BrnSliderContact,
	context: BrnSliderContext,
): BrnSliderHold {
	switch (brnSliderRangeModeOf(context)) {
		case 'none': {
			return heldFreely(contact);
		}
		case 'range': {
			return contact.on.kind === 'range' ? rangeHold(thumbs) : heldFreely(contact);
		}
		case 'only': {
			switch (contact.on.kind) {
				case 'range':
				case 'thumb': {
					return rangeHold(thumbs);
				}
				case 'track':
				case 'disabled-thumb': {
					return 'nothing';
				}
			}
		}
	}
}

export function brnSliderInSteps(by: number, context: BrnSliderContext): number {
	return Math.round(by / context.step) * context.step;
}

export function brnSliderShifted(values: readonly number[], by: number, context: BrnSliderContext): readonly number[] {
	const { min, max } = context;
	const lowest = min - Math.min(...values);
	const highest = max - Math.max(...values);
	const kept = brnSliderClamp(by, lowest, highest);
	return values.map((value) => brnSliderFixed(value + kept));
}
