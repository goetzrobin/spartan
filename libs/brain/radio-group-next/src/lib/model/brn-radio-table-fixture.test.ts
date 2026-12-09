import type { BrnRadioFacts, BrnRadioGroupEvent, BrnRadioGroupState } from './brn-radio-group-model';
import { nextBrnRadioGroupState } from './brn-radio-group-steps';
import type { BrnRadioEvent, BrnRadioState } from './brn-radio-model';
import { nextBrnRadioState } from './brn-radio-steps';

export type TestGroupEvent = BrnRadioGroupEvent<string, string, string>;
export type TestRadioState = BrnRadioState<string, string>;
export type TestRadioEvent = BrnRadioEvent<string, string>;

const FREE: BrnRadioFacts<string, string> = { radio: 'radio-b', value: 'b', blocked: false };
const BLOCKED: BrnRadioFacts<string, string> = { ...FREE, blocked: true };

export const groupStarts = {
	resting: { kind: 'resting', focused: null },
	'resting/focused': { kind: 'resting', focused: 'radio-a' },
	navigating: { kind: 'navigating', focused: null },
	'navigating/focused': { kind: 'navigating', focused: 'radio-a' },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, BrnRadioGroupState<string>>;

export const groupColumns = {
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
	const focused = step.state.kind === 'destroyed' ? [] : [`focused ${step.state.focused ?? 'none'}`];
	return [step.state.kind, ...focused, step.result.decision, JSON.stringify(step.commands)].join(' | ');
}

export const INDICATOR = 'dot';
export const PRESENCE = 'slot';
export const CHANGE = 3;
const STALE_CHANGE = 2;
const parts = { change: CHANGE, indicators: [INDICATOR], presences: [PRESENCE] };

export const radioStarts = {
	configuring: { kind: 'configuring', change: 0, indicators: [], presences: [] },
	'configuring/parts': { ...parts, kind: 'configuring' },
	unchecked: { ...parts, kind: 'unchecked' },
	entering: { ...parts, kind: 'entering' },
	checked: { ...parts, kind: 'checked' },
	'checked/bare': { kind: 'checked', change: CHANGE, indicators: [], presences: [] },
	leaving: { ...parts, kind: 'leaving' },
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, TestRadioState>;

export const radioColumns = {
	'checked-initialised': { type: 'checked-initialised', checked: true },
	'checked-initialised/unchecked': { type: 'checked-initialised', checked: false },
	'checked-input-changed': { type: 'checked-input-changed', checked: true },
	'checked-input-changed/unchecked': { type: 'checked-input-changed', checked: false },
	'disabled-input-changed': { type: 'disabled-input-changed' },
	'indicator-attached': { type: 'indicator-attached', indicator: 'ring' },
	'indicator-attached/known': { type: 'indicator-attached', indicator: INDICATOR },
	'indicator-detached': { type: 'indicator-detached', indicator: INDICATOR },
	'indicator-detached/unknown': { type: 'indicator-detached', indicator: 'ring' },
	'presence-attached': { type: 'presence-attached', presence: 'other-slot' },
	'presence-attached/known': { type: 'presence-attached', presence: PRESENCE },
	'presence-detached': { type: 'presence-detached', presence: PRESENCE },
	'presence-detached/unknown': { type: 'presence-detached', presence: 'other-slot' },
	'wait-ended/frame': { type: 'wait-ended', wait: { kind: 'frame', change: CHANGE } },
	'wait-ended/animations': { type: 'wait-ended', wait: { kind: 'animations', change: CHANGE } },
	'wait-ended/stale': { type: 'wait-ended', wait: { kind: 'animations', change: STALE_CHANGE } },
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
	const step = nextBrnRadioState<string, string>(before, radioColumns[column]);
	return [
		step.state.kind,
		step.result.decision,
		JSON.stringify(changes(before, step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}
