import { BrnToggle } from './lib/brn-toggle';

export * from './lib/brn-toggle';
export {
	brnRunToggleCommand,
	type BrnToggleChangeListener,
	type BrnToggleDirectiveCommand,
	type BrnToggleDirectiveEvent,
	type BrnToggleRunTarget,
	type BrnToggleTouchedListener,
} from './lib/brn-toggle-runner';
export * from './lib/model/brn-toggle-model';
export * from './lib/model/brn-toggle-update';
export * from './lib/model/brn-toggle-views';

export const BrnToggleImports = [BrnToggle] as const;
