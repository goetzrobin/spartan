import { BrnButton } from './lib/brn-button';

export { BrnButton } from './lib/brn-button';
export type {
	BrnButtonAriaDisabledSourceKind,
	BrnButtonAvailability,
	BrnButtonFocus,
	BrnButtonPointer,
	BrnButtonState,
} from './lib/model/brn-button-model';
export type { BrnButtonHost, BrnButtonType } from './lib/model/brn-button-views';

export const BrnButtonImports = [BrnButton] as const;
