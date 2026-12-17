import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
export * from './lib/brn-checkbox';
export * from './lib/brn-checkbox-button';
export * from './lib/brn-checkbox-group';
export * from './lib/brn-checkbox-indicator';
export * from './lib/brn-checkbox-indicator-presence';
export * from './lib/brn-checkbox-inputs';
export * from './lib/brn-checkbox-part';
export * from './lib/brn-checkbox-root';
export * from './lib/brn-checkbox-token';
export * from './lib/model/brn-checkbox-group-model';
export * from './lib/model/brn-checkbox-group-steps';
export * from './lib/model/brn-checkbox-group-views';
export * from './lib/model/brn-checkbox-indicator-model';
export * from './lib/model/brn-checkbox-indicator-steps';
export * from './lib/model/brn-checkbox-model';
export * from './lib/model/brn-checkbox-steps';
export * from './lib/model/brn-checkbox-views';

import { BrnCheckbox } from './lib/brn-checkbox';
import { BrnCheckboxButton } from './lib/brn-checkbox-button';
import { BrnCheckboxGroup } from './lib/brn-checkbox-group';
import { BrnCheckboxIndicator } from './lib/brn-checkbox-indicator';
import { BrnCheckboxIndicatorPresence } from './lib/brn-checkbox-indicator-presence';
import { BrnCheckboxInputs } from './lib/brn-checkbox-inputs';
import { BrnCheckboxRoot } from './lib/brn-checkbox-root';

export const BrnCheckboxImports = [
	BrnCheckbox,
	BrnCheckboxRoot,
	BrnCheckboxButton,
	BrnCheckboxInputs,
	BrnCheckboxIndicator,
	BrnCheckboxIndicatorPresence,
	BrnCheckboxGroup,
] as const;

export type BrnCheckboxChangeDetails = BrnFormControlChangeDetails<boolean>;
export type BrnCheckboxGroupChangeDetails = BrnFormControlChangeDetails<readonly string[]>;
