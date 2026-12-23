import type { BrnPressPolicies, BrnPressPolicy } from '@spartan-ng/brain/core';
import type { BrnPressedControl } from './brn-popover-focus-model';
import type { BrnPopoverContext, BrnPopoverModality } from './brn-popover-model';

export type BrnOutsideTarget = 'page' | 'added';

export type BrnOutsidePressMoment = 'focus-to-come' | 'focus-settled';

export interface BrnOutsidePressed {
	pressed: BrnPressedControl;
	target: BrnOutsideTarget;
	moment: BrnOutsidePressMoment;
}

export type BrnOutsidePressSetting = 'component' | BrnPressPolicy | BrnPressPolicies;

export interface BrnOverlayPressPolicy {
	readonly mouse: BrnPressPolicy;
	readonly touch: BrnPressPolicy | 'drag';
}

export type BrnOverlayPageCover = 'backdrop' | 'none';

export interface BrnOutsidePressScene {
	readonly modal: BrnPopoverContext['modal'];
	readonly cover: BrnOverlayPageCover;
}

export type BrnNamedOutsidePress = 'by-backdrop' | BrnOverlayPressPolicy;

export function brnConfiguredModal(modality: BrnPopoverModality): BrnOutsidePressScene['modal'] {
	if (modality.blocksPage) return true;
	return modality.focus === 'trapped' ? 'trap-focus' : false;
}

export function brnAppPressPolicies(setting: Exclude<BrnOutsidePressSetting, 'component'>): BrnPressPolicies {
	return typeof setting === 'object' ? setting : { mouse: setting, touch: setting };
}

export function brnComponentPressPolicies(component: BrnNamedOutsidePress, backdrop: boolean): BrnOverlayPressPolicy {
	if (component !== 'by-backdrop') return component;
	return { mouse: 'intentional', touch: backdrop ? 'intentional' : 'sloppy' };
}
