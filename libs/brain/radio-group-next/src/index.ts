import type { BrnFormControlChangeDetails } from '@spartan-ng/brain/form-control-next';
export * from './lib/brn-radio';
export * from './lib/brn-radio-button';
export * from './lib/brn-radio-group';
export * from './lib/brn-radio-group-token';
export * from './lib/brn-radio-indicator';
export * from './lib/brn-radio-indicator-presence';
export * from './lib/brn-radio-input';
export * from './lib/brn-radio-part';
export * from './lib/brn-radio-root';
export * from './lib/model/brn-radio-group-model';
export * from './lib/model/brn-radio-group-steps';
export * from './lib/model/brn-radio-model';
export * from './lib/model/brn-radio-steps';
export * from './lib/model/brn-radio-views';

import { BrnRadio } from './lib/brn-radio';
import { BrnRadioButton } from './lib/brn-radio-button';
import { BrnRadioGroup } from './lib/brn-radio-group';
import { BrnRadioIndicator } from './lib/brn-radio-indicator';
import { BrnRadioIndicatorPresence } from './lib/brn-radio-indicator-presence';
import { BrnRadioInput } from './lib/brn-radio-input';
import { BrnRadioRoot } from './lib/brn-radio-root';

export const BrnRadioGroupImports = [
	BrnRadioGroup,
	BrnRadio,
	BrnRadioRoot,
	BrnRadioButton,
	BrnRadioInput,
	BrnRadioIndicator,
	BrnRadioIndicatorPresence,
] as const;

export type BrnRadioGroupChangeDetails<T> = BrnFormControlChangeDetails<T | undefined>;
