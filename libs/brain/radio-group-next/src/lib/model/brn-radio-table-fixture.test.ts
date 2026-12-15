import type { BrnRadioFacts, BrnRadioGroupEvent, BrnRadioGroupState } from './brn-radio-group-model';
import { nextBrnRadioGroupState } from './brn-radio-group-steps';
import type { BrnRadioEvent, BrnRadioState } from './brn-radio-model';
import { nextBrnRadioState } from './brn-radio-steps';

export type TestGroupEvent = BrnRadioGroupEvent<string, string, string>;
export type TestRadioState = BrnRadioState<string, string, string>;
export type TestRadioEvent = BrnRadioEvent<string, string, string>;

const FREE: BrnRadioFacts<string, string> = { radio: 'radio-b', value: 'b', blocked: false };
const BLOCKED: BrnRadioFacts<string, string> = { ...FREE, blocked: true };

const RADIOS: readonly string[] = ['radio-a', 'radio-b'];

export const groupStarts = {
	resting: { kind: 'resting', focused: null, radios: RADIOS },
	'resting/focused': { kind: 'resting', focused: 'radio-a', radios: RADIOS },
	'resting/bare': { kind: 'resting', focused: null, radios: [] },
	navigating: { kind: 'navigating', focused: null, radios: RADIOS },
	'navigating/focused': { kind: 'navigating', focused: 'radio-a', radios: RADIOS },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnRadioGroupState<string>>;

export const groupColumns = {
	'radio-added': { type: 'radio-added', radio: 'radio-c' },
	'radio-added/known': { type: 'radio-added', radio: 'radio-a' },
	'radio-removed': { type: 'radio-removed', radio: 'radio-a' },
	'radio-removed/unknown': { type: 'radio-removed', radio: 'radio-c' },
	'display-changed': { type: 'display-changed' },
	'arrow-key-pressed': { type: 'arrow-key-pressed' },
	'arrow-key-released': { type: 'arrow-key-released' },
	'radio-focused': { type: 'radio-focused', facts: FREE, cause: 'focus' },
	'radio-focused/blocked': { type: 'radio-focused', facts: BLOCKED, cause: 'focus' },
	'radio-focused/same': { type: 'radio-focused', facts: { ...FREE, radio: 'radio-a', value: 'a' }, cause: 'focus' },
	'radio-pressed': { type: 'radio-pressed', facts: FREE, cause: 'click' },
	'radio-pressed/blocked': { type: 'radio-pressed', facts: BLOCKED, cause: 'click' },
	'native-input-clicked': { type: 'native-input-clicked', facts: FREE, cause: 'input' },
	'native-input-clicked/blocked': { type: 'native-input-clicked', facts: BLOCKED, cause: 'input' },
	'native-input-focused': { type: 'native-input-focused', facts: FREE },
	'radio-disabled': { type: 'radio-disabled', radio: 'radio-a' },
	'radio-disabled/other': { type: 'radio-disabled', radio: 'radio-b' },
	'focus-left': { type: 'focus-left' },
	'select-requested': { type: 'select-requested', value: 'c' },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, TestGroupEvent>;

export type GroupRow = keyof typeof groupStarts;
export type GroupColumn = keyof typeof groupColumns;

export function groupOutcomeOf(row: GroupRow, column: GroupColumn): string {
	const before: BrnRadioGroupState<string> = groupStarts[row];
	const step = nextBrnRadioGroupState<string, string, string>(before, groupColumns[column]);
	const held =
		step.state.kind === 'destroyed'
			? []
			: [`focused ${step.state.focused ?? 'none'}`, `radios ${step.state.radios.join(',')}`];
	return [step.state.kind, ...held, step.result.decision, JSON.stringify(step.commands)].join(' | ');
}

export const INDICATOR = 'dot';
export const PRESENCE = 'slot';
export const CHANGE = 3;
const STALE_CHANGE = 2;
export const BUTTON = 'knob';
const parts = {
	change: CHANGE,
	disabled: false,
	itemDisabled: false,
	indicators: [INDICATOR],
	presences: [{ presence: PRESENCE, keepMounted: false }],
	buttons: [BUTTON],
};

const kept = { ...parts, presences: [{ presence: PRESENCE, keepMounted: true }] };

export const radioStarts = {
	configuring: {
		kind: 'configuring',
		change: 0,
		disabled: false,
		itemDisabled: false,
		indicators: [],
		presences: [],
		buttons: [],
	},
	'configuring/parts': { ...parts, kind: 'configuring' },
	'configuring/keep-mounted': { ...kept, kind: 'configuring' },
	unchecked: { ...parts, kind: 'unchecked' },
	'unchecked/keep-mounted': { ...kept, kind: 'unchecked' },
	entering: { ...parts, kind: 'entering' },
	'entering/keep-mounted': { ...kept, kind: 'entering' },
	checked: { ...parts, kind: 'checked' },
	'checked/keep-mounted': { ...kept, kind: 'checked' },
	'checked/bare': {
		kind: 'checked',
		change: CHANGE,
		disabled: false,
		itemDisabled: false,
		indicators: [],
		presences: [],
		buttons: [],
	},
	'checked/disabled': { ...parts, kind: 'checked', disabled: true },
	'checked/item-disabled': { ...parts, kind: 'checked', itemDisabled: true },
	leaving: { ...parts, kind: 'leaving' },
	'leaving/keep-mounted': { ...kept, kind: 'leaving' },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, TestRadioState>;

export const radioColumns = {
	initialised: { type: 'initialised', checked: true, disabled: false },
	'initialised/unchecked': { type: 'initialised', checked: false, disabled: true },
	'display-changed': { type: 'display-changed', checked: true, disabled: false },
	'display-changed/unchecked': { type: 'display-changed', checked: false, disabled: false },
	'display-changed/disabled': { type: 'display-changed', checked: true, disabled: true },
	'button-attached': { type: 'button-attached', button: 'other-knob' },
	'button-attached/known': { type: 'button-attached', button: BUTTON },
	'button-detached': { type: 'button-detached', button: BUTTON },
	'button-detached/unknown': { type: 'button-detached', button: 'other-knob' },
	'indicator-attached': { type: 'indicator-attached', indicator: 'ring' },
	'indicator-attached/known': { type: 'indicator-attached', indicator: INDICATOR },
	'indicator-detached': { type: 'indicator-detached', indicator: INDICATOR },
	'indicator-detached/unknown': { type: 'indicator-detached', indicator: 'ring' },
	'presence-attached': { type: 'presence-attached', presence: 'other-slot', keepMounted: false },
	'presence-attached/known': { type: 'presence-attached', presence: PRESENCE, keepMounted: false },
	'presence-attached/keep-mounted': { type: 'presence-attached', presence: 'other-slot', keepMounted: true },
	'presence-detached': { type: 'presence-detached', presence: PRESENCE },
	'presence-detached/unknown': { type: 'presence-detached', presence: 'other-slot' },
	'keep-mounted-input-changed': { type: 'keep-mounted-input-changed', presence: PRESENCE, keepMounted: true },
	'keep-mounted-input-changed/off': { type: 'keep-mounted-input-changed', presence: PRESENCE, keepMounted: false },
	'keep-mounted-input-changed/unknown': {
		type: 'keep-mounted-input-changed',
		presence: 'other-slot',
		keepMounted: true,
	},
	'wait-ended/frame': { type: 'wait-ended', wait: { kind: 'frame', change: CHANGE } },
	'wait-ended/animations': { type: 'wait-ended', wait: { kind: 'animations', change: CHANGE } },
	'wait-ended/stale': { type: 'wait-ended', wait: { kind: 'animations', change: STALE_CHANGE } },
	'id-changed': { type: 'id-changed' },
	'item-disabled-changed': { type: 'item-disabled-changed', disabled: true },
	'item-disabled-changed/off': { type: 'item-disabled-changed', disabled: false },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, TestRadioEvent>;

export type RadioRow = keyof typeof radioStarts;
export type RadioColumn = keyof typeof radioColumns;

function changes(before: TestRadioState, after: TestRadioState): Record<string, unknown> {
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

export function radioOutcomeOf(row: RadioRow, column: RadioColumn): string {
	const before: TestRadioState = radioStarts[row];
	const step = nextBrnRadioState<string, string, string>(before, radioColumns[column]);
	return [
		step.state.kind,
		step.result.decision,
		JSON.stringify(changes(before, step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}
