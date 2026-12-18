import { BrnCollapsible } from './lib/brn-collapsible';
import { BrnCollapsiblePanel } from './lib/brn-collapsible-panel';
import { BrnCollapsiblePresence } from './lib/brn-collapsible-presence';
import { BrnCollapsibleTrigger } from './lib/brn-collapsible-trigger';

export * from './lib/brn-collapsible';
export { brnObserveCollapsiblePanel } from './lib/brn-collapsible-dom';
export * from './lib/brn-collapsible-panel';
export * from './lib/brn-collapsible-presence';
export * from './lib/brn-collapsible-runner';
export * from './lib/brn-collapsible-token';
export * from './lib/brn-collapsible-trigger';
export * from './lib/model/brn-collapsible-derived';
export * from './lib/model/brn-collapsible-model';
export { brnCollapsibleWaitEndEvent, type BrnCollapsibleWaitEnd } from './lib/model/brn-collapsible-motion';
export * from './lib/model/brn-collapsible-steps';

export const BrnCollapsibleImports = [
	BrnCollapsible,
	BrnCollapsibleTrigger,
	BrnCollapsiblePanel,
	BrnCollapsiblePresence,
] as const;
