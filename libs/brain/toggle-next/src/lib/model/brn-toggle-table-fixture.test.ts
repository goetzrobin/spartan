import {
	BRN_TOGGLE_INITIAL_STATE,
	type BrnToggleEvent,
	type BrnToggleState,
	type BrnToggleStep,
} from './brn-toggle-model';

export type Listener = 'on-change' | 'on-touched' | 'other-change' | 'other-touched';
export type State = BrnToggleState<Listener, Listener>;
export type Event = BrnToggleEvent<Listener, Listener>;
export type Step = BrnToggleStep<Listener, Listener>;

const UNBOUND: Extract<State, { kind: 'unbound' }> = { ...BRN_TOGGLE_INITIAL_STATE, kind: 'unbound', seed: 'default' };
const RESTING: Extract<State, { kind: 'resting' }> = {
	kind: 'resting',
	pressed: false,
	control: 'uncontrolled',
	disabled: false,
	asks: 0,
	form: { disabled: false, change: null, touched: null },
};
const ASKING: Extract<State, { kind: 'asking' }> = { ...RESTING, kind: 'asking', asks: 1, next: true };
const ATTACHED = { disabled: false, change: 'on-change', touched: 'on-touched' } as const;

export const rows = {
	unbound: UNBOUND,
	'unbound/controlled': { ...UNBOUND, control: 'controlled', pressed: true },
	'unbound/form-seeded': { ...UNBOUND, seed: 'form', pressed: true },
	resting: RESTING,
	'resting/pressed': { ...RESTING, pressed: true },
	'resting/controlled': { ...RESTING, control: 'controlled' },
	'resting/disabled': { ...RESTING, disabled: true },
	'resting/form-disabled': { ...RESTING, form: { ...ATTACHED, disabled: true } },
	'resting/form': { ...RESTING, form: ATTACHED },
	asking: ASKING,
	'asking/unpressing': { ...ASKING, pressed: true, next: false },
	'asking/controlled': { ...ASKING, control: 'controlled' },
	'asking/form': { ...ASKING, form: ATTACHED },
	'asking/disabled': { ...ASKING, disabled: true },
} as const satisfies Record<string, State>;

export const columns = {
	'inputs-bound': { type: 'inputs-bound' },
	'pressed-input-changed/true': { type: 'pressed-input-changed', value: true },
	'pressed-input-changed/false': { type: 'pressed-input-changed', value: false },
	'pressed-input-changed/undefined': { type: 'pressed-input-changed', value: undefined },
	'default-pressed-input-changed/true': { type: 'default-pressed-input-changed', value: true },
	'default-pressed-input-changed/false': { type: 'default-pressed-input-changed', value: false },
	'disabled-input-changed/true': { type: 'disabled-input-changed', value: true },
	'disabled-input-changed/false': { type: 'disabled-input-changed', value: false },
	activated: { type: 'activated' },
	'program-toggle': { type: 'program-toggle' },
	'change-cancelled': { type: 'change-cancelled', ask: 1 },
	'change-cancelled/stale': { type: 'change-cancelled', ask: 0 },
	'change-answered': { type: 'change-answered', ask: 1 },
	'change-answered/stale': { type: 'change-answered', ask: 0 },
	'form-value-written/true': { type: 'form-value-written', value: true },
	'form-value-written/false': { type: 'form-value-written', value: false },
	'form-value-written/null': { type: 'form-value-written', value: null },
	'form-disabled-changed/true': { type: 'form-disabled-changed', disabled: true },
	'form-disabled-changed/false': { type: 'form-disabled-changed', disabled: false },
	'form-change-registered': { type: 'form-change-registered', listener: 'other-change' },
	'form-touched-registered': { type: 'form-touched-registered', listener: 'other-touched' },
	blurred: { type: 'blurred' },
} as const satisfies Record<string, Event>;

export type Row = keyof typeof rows;
export type ColumnName = keyof typeof columns;

export function rowKind(row: Row): State['kind'] {
	return rows[row].kind;
}

export function columnType(column: ColumnName): Event['type'] {
	return columns[column].type;
}

function changedFields(before: State, after: State): Record<string, unknown> {
	const previous: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(
			([key, value]) => key !== 'kind' && JSON.stringify(previous[key]) !== JSON.stringify(value),
		),
	);
}

export function outcomeOf(before: State, step: Step): string {
	return [step.state.kind, JSON.stringify(changedFields(before, step.state)), JSON.stringify(step.commands)].join(
		' | ',
	);
}
