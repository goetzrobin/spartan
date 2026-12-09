import { BrnCollapsible } from './lib/brn-collapsible';
import { BrnCollapsibleContent } from './lib/brn-collapsible-content';
import { BrnCollapsiblePresence } from './lib/brn-collapsible-presence';
import { BrnCollapsibleTrigger } from './lib/brn-collapsible-trigger';

export * from './lib/brn-collapsible';
export * from './lib/brn-collapsible-content';
export { brnObserveCollapsibleContent } from './lib/brn-collapsible-dom';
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
	BrnCollapsibleContent,
	BrnCollapsiblePresence,
] as const;
