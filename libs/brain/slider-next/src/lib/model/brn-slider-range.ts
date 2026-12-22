import { brnSliderRangeModeOf, type BrnSliderContact, type BrnSliderContext } from './brn-slider-model';
import { brnSliderClamp, brnSliderFixed } from './brn-slider-numbers';

export type BrnSliderHold = 'thumb' | 'range' | 'nothing';

function rangeHold(contact: BrnSliderContact): BrnSliderHold {
	return contact.thumbs.some((thumb) => thumb.disabled) ? 'nothing' : 'range';
}

function heldFreely(contact: BrnSliderContact): BrnSliderHold {
	return contact.on.kind === 'disabled-thumb' ? 'nothing' : 'thumb';
}

export function brnSliderHoldOf(contact: BrnSliderContact, context: BrnSliderContext): BrnSliderHold {
	switch (brnSliderRangeModeOf(context)) {
		case 'none': {
			return heldFreely(contact);
		}
		case 'range': {
			return contact.on.kind === 'range' ? rangeHold(contact) : heldFreely(contact);
		}
		case 'only': {
			switch (contact.on.kind) {
				case 'range':
				case 'thumb': {
					return rangeHold(contact);
				}
				case 'track':
				case 'disabled-thumb': {
					return 'nothing';
				}
			}
		}
	}
}

export function brnSliderShifted(values: readonly number[], by: number, context: BrnSliderContext): readonly number[] {
	const { min, max, step } = context;
	const lowest = min - Math.min(...values);
	const highest = max - Math.max(...values);
	const delta = Number.isFinite(by) ? Math.round(by / step) * step : by;
	const kept = brnSliderClamp(delta, lowest, highest);
	return values.map((value) => brnSliderFixed(value + kept));
}
