import { BrnToggle } from '@spartan-ng/brain/toggle-next';
import { BrnToggleGroup } from './lib/brn-toggle-group';

export * from './lib/brn-toggle-group';
export {
	BRN_TOGGLE_GROUP_DEFAULTS,
	provideBrnToggleGroupConfig,
	type BrnToggleGroupConfig,
	type BrnToggleGroupSettingSignals,
} from './lib/brn-toggle-group-config';
export * from './lib/brn-toggle-group-token';
export * from './lib/model/brn-toggle-group-model';
export * from './lib/model/brn-toggle-group-update';
export * from './lib/model/brn-toggle-group-views';

export const BrnToggleGroupImports = [BrnToggleGroup, BrnToggle] as const;
