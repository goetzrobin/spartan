import type { BrnPressPolicies } from '@spartan-ng/brain/core/pure';
import type { BrnPopoverState } from './brn-popover-model';
import {
	type BrnNamedOutsidePress,
	type BrnOutsidePressMoment,
	type BrnOutsidePressScene,
	type BrnOutsidePressSetting,
	type BrnOverlayPageCover,
	type BrnOverlayPressPolicy,
	brnAppPressPolicies,
	brnComponentPressPolicies,
} from './brn-popover-outside-press';

export type { BrnOverlayPageCover, BrnOverlayPressPolicy } from './brn-popover-outside-press';

export type BrnOverlayPressInput = keyof BrnPressPolicies;

export type BrnOverlayPressMoment = 'press' | 'click' | 'drag' | 'lift' | 'tap';

export function brnOutsidePressMoment(moment: BrnOverlayPressMoment): BrnOutsidePressMoment {
	switch (moment) {
		case 'press':
		case 'tap':
		case 'lift': {
			return 'focus-to-come';
		}
		case 'click':
		case 'drag': {
			return 'focus-settled';
		}
	}
}

export interface BrnOverlayPressPolicySource {
	state(): BrnPopoverState;
	outsidePress(): BrnOutsidePressSetting;
	readonly behavior: { outsidePress(scene: BrnOutsidePressScene): BrnNamedOutsidePress };
}

export function brnDragPressPolicy(cover: BrnOverlayPageCover): BrnOverlayPressPolicy {
	switch (cover) {
		case 'backdrop': {
			return { mouse: 'intentional', touch: 'intentional' };
		}
		case 'none': {
			return { mouse: 'intentional', touch: 'drag' };
		}
	}
}

export function brnDragOutsidePress(scene: BrnOutsidePressScene): BrnOverlayPressPolicy {
	return brnDragPressPolicy(scene.cover);
}

/** Closes on the press of a mouse, and once a touch moves or lifts: the select of Base UI. */
export function brnSloppyOutsidePress(): BrnOverlayPressPolicy {
	return { mouse: 'sloppy', touch: 'sloppy' };
}

/** Closes on the press of a mouse, and on the click of a tap but not on a scroll: the combobox of Base UI. */
export function brnSloppyMouseOutsidePress(): BrnOverlayPressPolicy {
	return { mouse: 'sloppy', touch: 'intentional' };
}

export const brnPopoverOutsidePress = brnDragOutsidePress;

export function brnRegisteredPressPolicy(
	setting: BrnOutsidePressSetting,
	component: BrnNamedOutsidePress,
	cover: BrnOverlayPageCover,
): BrnOverlayPressPolicy {
	if (setting !== 'component') return brnAppPressPolicies(setting);
	return brnComponentPressPolicies(component, cover === 'backdrop');
}

export function brnOpenPressPolicy(
	source: BrnOverlayPressPolicySource,
	cover: BrnOverlayPageCover,
): BrnOverlayPressPolicy | null {
	const state = source.state();
	if (state.kind !== 'open') return null;
	const component = source.behavior.outsidePress({ modal: state.modality.modal, cover });
	return brnRegisteredPressPolicy(source.outsidePress(), component, cover);
}

function mouseMoments(policy: BrnOverlayPressPolicy['mouse']): readonly BrnOverlayPressMoment[] {
	switch (policy) {
		case 'sloppy': {
			return ['press'];
		}
		case 'intentional': {
			return ['click'];
		}
	}
}

function touchMoments(policy: BrnOverlayPressPolicy['touch']): readonly BrnOverlayPressMoment[] {
	switch (policy) {
		case 'intentional': {
			return ['click'];
		}
		case 'drag': {
			return ['drag', 'click'];
		}
		case 'sloppy': {
			return ['drag', 'lift', 'tap'];
		}
	}
}

export function brnPressCloses(
	policy: BrnOverlayPressPolicy,
	input: BrnOverlayPressInput,
	moment: BrnOverlayPressMoment,
): boolean {
	switch (input) {
		case 'mouse': {
			return mouseMoments(policy.mouse).includes(moment);
		}
		case 'touch': {
			return touchMoments(policy.touch).includes(moment);
		}
	}
}
