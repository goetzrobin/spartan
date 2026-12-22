import type { BrnPressPolicies, BrnPressPolicy } from '@spartan-ng/brain/core';

export type BrnOutsidePressSetting = 'component' | BrnPressPolicy | BrnPressPolicies;

export type BrnComponentOutsidePress = 'unnamed' | 'by-backdrop' | BrnPressPolicies;

export function brnAppPressPolicies(setting: Exclude<BrnOutsidePressSetting, 'component'>): BrnPressPolicies {
	return typeof setting === 'object' ? setting : { mouse: setting, touch: setting };
}

export function brnComponentPressPolicies(
	component: Exclude<BrnComponentOutsidePress, 'unnamed'>,
	backdrop: boolean,
): BrnPressPolicies {
	if (component !== 'by-backdrop') return component;
	return { mouse: 'intentional', touch: backdrop ? 'intentional' : 'sloppy' };
}
