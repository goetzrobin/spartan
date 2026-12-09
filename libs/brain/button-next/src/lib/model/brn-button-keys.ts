import type { BrnButtonHost } from './brn-button-views';

export type BrnButtonKeyAction = 'pass' | 'prevent' | 'swallow' | 'click' | 'prevent-and-click';

export interface BrnButtonKey {
	readonly key: string;
	readonly own: boolean;
	readonly prevented: boolean;
}

export interface BrnButtonKeyHost {
	readonly host: BrnButtonHost;
	readonly link: boolean;
	readonly blocked: boolean;
}

export type BrnButtonKeyDecision = (button: BrnButtonKeyHost, event: BrnButtonKey) => BrnButtonKeyAction;

const ENTER = 'Enter';
const SPACE = ' ';
const TAB = 'Tab';

function activates(key: string): boolean {
	return key === ENTER || key === SPACE;
}

function blockedKey(key: string): BrnButtonKeyAction {
	if (activates(key)) return 'swallow';
	return key === TAB ? 'pass' : 'prevent';
}

export function brnButtonKeyDown(button: BrnButtonKeyHost, event: BrnButtonKey): BrnButtonKeyAction {
	if (button.blocked) return blockedKey(event.key);
	if (button.host !== 'custom' || !event.own || event.prevented) return 'pass';
	if (event.key === SPACE) return 'prevent';
	if (event.key !== ENTER || button.link) return 'pass';
	return 'prevent-and-click';
}

export function brnButtonKeyUp(button: BrnButtonKeyHost, event: BrnButtonKey): BrnButtonKeyAction {
	if (button.blocked) return event.key === SPACE ? 'swallow' : 'pass';
	if (button.host !== 'custom' || !event.own || event.prevented || event.key !== SPACE) return 'pass';
	return 'click';
}

export function brnButtonActivation(blocked: boolean): BrnButtonKeyAction {
	return blocked ? 'swallow' : 'pass';
}

export function brnButtonPointerDown(blocked: boolean): BrnButtonKeyAction {
	return blocked ? 'prevent' : 'pass';
}
