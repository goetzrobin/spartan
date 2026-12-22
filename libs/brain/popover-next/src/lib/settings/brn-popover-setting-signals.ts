import { type Signal, computed } from '@angular/core';
import type { BrnPopoverSettingSignals } from '../brn-popover-api';
import {
	type BrnPopoverConfig,
	type BrnPopoverOverride,
	type BrnPopoverSetting,
	brnResolveSetting,
} from './brn-popover-settings';

export type BrnTemplateSettings = { readonly [Key in BrnPopoverSetting]: () => BrnPopoverConfig[Key] | undefined };

export function brnSettingSignals(
	config: BrnPopoverConfig,
	overrides: Signal<readonly BrnPopoverOverride[]>,
	fromTemplate: BrnTemplateSettings,
): BrnPopoverSettingSignals {
	const setting = <Key extends BrnPopoverSetting>(key: Key) =>
		computed(() => brnResolveSetting(key, config, overrides(), fromTemplate[key]()));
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
		outsidePress: setting('outsidePress'),
	};
}
