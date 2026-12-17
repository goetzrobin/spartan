import { type BrnButtonHost, brnButtonActsAsButton } from './brn-button-views';

export type BrnButtonKeyAction = 'pass' | 'prevent' | 'swallow' | 'click' | 'prevent-and-click';

export interface BrnButtonKey {
	readonly key: string;
	readonly own: boolean;
	readonly prevented: boolean;
}

export interface BrnButtonKeyHost {
	readonly host: BrnButtonHost;
	readonly blocked: boolean;
}

export type BrnButtonKeyDecision = (button: BrnButtonKeyHost, event: BrnButtonKey) => BrnButtonKeyAction;

const ENTER = 'Enter';
const SPACE = ' ';
const KEYS_PASSED_WHILE_BLOCKED: readonly string[] = [
	'Tab',
	'ArrowUp',
	'ArrowDown',
	'ArrowLeft',
	'ArrowRight',
	'Home',
	'End',
];

function activates(key: string): boolean {
	return key === ENTER || key === SPACE;
}

function blockedKey(key: string): BrnButtonKeyAction {
	if (activates(key)) return 'swallow';
	return KEYS_PASSED_WHILE_BLOCKED.includes(key) ? 'pass' : 'prevent';
}

function handlesOwnKey(button: BrnButtonKeyHost, event: BrnButtonKey): boolean {
	return brnButtonActsAsButton(button.host) && event.own && !event.prevented;
}

export function brnButtonKeyDown(button: BrnButtonKeyHost, event: BrnButtonKey): BrnButtonKeyAction {
	if (button.blocked) return blockedKey(event.key);
	if (!handlesOwnKey(button, event)) return 'pass';
	if (event.key === SPACE) return 'prevent';
	if (event.key !== ENTER || button.host === 'custom-link') return 'pass';
	return 'prevent-and-click';
}

export function brnButtonKeyUp(button: BrnButtonKeyHost, event: BrnButtonKey): BrnButtonKeyAction {
	if (button.blocked) return event.key === SPACE ? 'swallow' : 'pass';
	return handlesOwnKey(button, event) && event.key === SPACE ? 'click' : 'pass';
}

export function brnButtonActivation(blocked: boolean): BrnButtonKeyAction {
	return blocked ? 'swallow' : 'pass';
}

export function brnButtonPointerDown(blocked: boolean): BrnButtonKeyAction {
	return blocked ? 'prevent' : 'pass';
}
