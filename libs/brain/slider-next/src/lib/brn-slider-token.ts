import { inject, InjectionToken, type Signal } from '@angular/core';
import type { BrnOrientation, BrnProgramOutcome, BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnSliderSettings } from './brn-slider-config';
import type { BrnSliderAxis, BrnSliderThumbElements } from './brn-slider-dom';
import type { BrnSliderThumbFocus } from './brn-slider-focus';
import type { BrnSliderEvent, BrnSliderResult, BrnSliderState } from './model/brn-slider-model';
import type { BrnSliderLayout, BrnSliderStyle } from './model/brn-slider-views';

export interface BrnSliderMarks {
	readonly orientation: BrnOrientation;
	readonly disabled: '' | null;
	readonly dragging: '' | null;
	readonly touched: '' | null;
	readonly dirty: '' | null;
	readonly filled: '' | null;
	readonly focused: '' | null;
	readonly valid: '' | null;
	readonly invalid: '' | null;
}

export interface BrnSliderRef {
	readonly element: HTMLElement;
	readonly state: Signal<BrnSliderState>;
	readonly values: Signal<readonly number[]>;
	readonly settings: BrnSliderSettings;
	readonly disabled: Signal<boolean>;
	readonly name: Signal<string | null>;
	readonly form: Signal<string | undefined>;
	readonly required: Signal<boolean>;
	readonly invalid: Signal<boolean>;
	readonly labelledBy: Signal<string | null>;
	readonly labelId: Signal<string>;
	readonly controlId: Signal<string>;
	readonly marks: Signal<BrnSliderMarks>;
	readonly layout: Signal<BrnSliderLayout>;
	readonly indicatorStyle: Signal<BrnSliderStyle>;
	readonly inputIds: Signal<readonly string[]>;
	direction(): BrnTextDirection;
	axis(): BrnSliderAxis;
	thumbElements(): readonly BrnSliderThumbElements[];
	format(value: number): string;
	formatGiven(): boolean;
	send(event: BrnSliderEvent<Event>): BrnProgramOutcome<BrnSliderResult>;
	render(): void;
	readonly registerThumbFocus: BrnSliderThumbFocus;
}

export const BRN_SLIDER = new InjectionToken<BrnSliderRef>('BrnSlider');

export function injectBrnSlider(part: string): BrnSliderRef {
	const root = inject(BRN_SLIDER, { optional: true });
	if (root === null) {
		throw new Error(
			`${part}: BrnSliderRoot is missing. Slider parts read their state from the slider root. Fix: place ${part} inside an element with \`brnSliderRoot\`.`,
		);
	}
	return root;
}

export function brnSliderThumbIdOf(state: BrnSliderState, index: number): string | null {
	switch (state.kind) {
		case 'destroyed': {
			return null;
		}
		case 'live': {
			return state.thumbs[index]?.id ?? null;
		}
	}
}
