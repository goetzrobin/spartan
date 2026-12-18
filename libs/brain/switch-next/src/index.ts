import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
export * from './lib/brn-switch';
export * from './lib/brn-switch-button';
export {
	BRN_SWITCH_DEFAULTS,
	provideBrnSwitchConfig,
	type BrnSwitchConfig,
	type BrnSwitchSettings,
} from './lib/brn-switch-config';
export * from './lib/brn-switch-inputs';
export * from './lib/brn-switch-part';
export * from './lib/brn-switch-root';
export * from './lib/brn-switch-thumb';
export * from './lib/brn-switch-token';
export * from './lib/model/brn-switch-model';
export * from './lib/model/brn-switch-steps';
export * from './lib/model/brn-switch-views';

import { BrnSwitch } from './lib/brn-switch';
import { BrnSwitchButton } from './lib/brn-switch-button';
import { BrnSwitchInputs } from './lib/brn-switch-inputs';
import { BrnSwitchRoot } from './lib/brn-switch-root';
import { BrnSwitchThumb } from './lib/brn-switch-thumb';

export const BrnSwitchImports = [BrnSwitch, BrnSwitchRoot, BrnSwitchButton, BrnSwitchInputs, BrnSwitchThumb] as const;

export type BrnSwitchChangeDetails = BrnFormControlChangeDetails<boolean>;
