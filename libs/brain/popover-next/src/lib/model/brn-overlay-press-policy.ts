import type { BrnPressPolicies, BrnPressPolicy } from '@spartan-ng/brain/core/pure';
import {
	type BrnComponentOutsidePress,
	type BrnOutsidePressSetting,
	brnAppPressPolicies,
	brnComponentPressPolicies,
} from './brn-popover-outside-press';

export type BrnOverlayPressInput = keyof BrnPressPolicies;

export type BrnOverlayPressMoment = 'press' | 'click' | 'drag' | 'lift' | 'tap';

export interface BrnOverlayPressPolicy {
	readonly mouse: BrnPressPolicy;
	readonly touch: BrnPressPolicy | 'drag';
}

export type BrnOverlayPageCover = 'backdrop' | 'none';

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

export function brnRegisteredPressPolicy(
	setting: BrnOutsidePressSetting,
	component: BrnComponentOutsidePress,
	cover: BrnOverlayPageCover,
): BrnOverlayPressPolicy {
	if (setting !== 'component') return brnAppPressPolicies(setting);
	if (component === 'unnamed') return brnDragPressPolicy(cover);
	return brnComponentPressPolicies(component, cover === 'backdrop');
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
