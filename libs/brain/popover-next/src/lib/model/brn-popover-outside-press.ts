import type { BrnPressPolicies, BrnPressPolicy } from '@spartan-ng/brain/core';

export type BrnOutsidePressSetting = 'component' | BrnPressPolicy | BrnPressPolicies;

export type BrnComponentOutsidePress = 'by-backdrop' | BrnPressPolicies;

function componentPolicies(component: BrnComponentOutsidePress, backdrop: boolean): BrnPressPolicies {
	if (component !== 'by-backdrop') return component;
	return { mouse: 'intentional', touch: backdrop ? 'intentional' : 'sloppy' };
}

export function brnOutsidePressPolicies(
	setting: BrnOutsidePressSetting,
	component: BrnComponentOutsidePress,
	backdrop: boolean,
): BrnPressPolicies {
	if (typeof setting === 'object') return setting;
	switch (setting) {
		case 'component': {
			return componentPolicies(component, backdrop);
		}
		case 'intentional':
		case 'sloppy': {
			return { mouse: setting, touch: setting };
		}
	}
}
