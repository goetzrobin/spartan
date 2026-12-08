import { type Signal, computed } from '@angular/core';
import type { BrnPopoverSettingSignals } from '../brn-popover-api';
import {
	type BrnPopoverLayer,
	type BrnPopoverSetting,
	type BrnPopoverSettings,
	brnResolveSetting,
} from './brn-popover-settings';

export type BrnTemplateSettings = { readonly [Key in BrnPopoverSetting]: () => BrnPopoverSettings[Key] | undefined };

export function brnSettingSignals(
	config: BrnPopoverSettings,
	layers: Signal<readonly BrnPopoverLayer[]>,
	fromTemplate: BrnTemplateSettings,
): BrnPopoverSettingSignals {
	const setting = <Key extends BrnPopoverSetting>(key: Key) =>
		computed(() => brnResolveSetting(key, config, layers(), fromTemplate[key]()));
	return {
		side: setting('side'),
		align: setting('align'),
		sideOffset: setting('sideOffset'),
		alignOffset: setting('alignOffset'),
		collisionPadding: setting('collisionPadding'),
		sideCollision: setting('sideCollision'),
		alignCollision: setting('alignCollision'),
		fallbackAxisSide: setting('fallbackAxisSide'),
		arrowPadding: setting('arrowPadding'),
		trackPosition: setting('trackPosition'),
		scrollBehavior: setting('scrollBehavior'),
	};
}
