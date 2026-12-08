import type { BrnMs, BrnPx } from '@spartan-ng/brain/core';
import {
	brnInitialTabsPagingState,
	type BrnTabsPagingEvent,
	type BrnTabsPagingMetrics,
	type BrnTabsPagingState,
	type BrnTabsPagingStep,
} from './brn-tabs-paging-model';
import type { BrnTabsPagingTiming } from './brn-tabs-paging-steps';

export type State = BrnTabsPagingState;
export type Event = BrnTabsPagingEvent<string>;
export type Step = BrnTabsPagingStep<string>;

const px = (value: number): BrnPx => value as BrnPx;

export const TIMING: BrnTabsPagingTiming = { holdDelay: 650 as BrnMs, holdInterval: 100 as BrnMs };

export const METRICS: BrnTabsPagingMetrics = { view: px(300), content: px(1000), host: px(360), direction: 'ltr' };
const FITTING: BrnTabsPagingMetrics = { view: px(300), content: px(200), host: px(360), direction: 'rtl' };

const RESTING: Extract<State, { kind: 'resting' }> = {
	...brnInitialTabsPagingState(px(0)),
	kind: 'resting',
	paginated: true,
	max: px(700),
	distance: px(100),
};
const HOLDING: Extract<State, { kind: 'holding' }> = { ...RESTING, kind: 'holding', toward: 'after', holds: 1 };

export const rows = {
	resting: RESTING,
	'resting/start': { ...RESTING, distance: px(0) },
	'resting/disabled': { ...RESTING, disabled: true, paginated: false },
	holding: HOLDING,
	'holding/near-end': { ...HOLDING, distance: px(650) },
	destroyed: { ...RESTING, kind: 'destroyed' },
} as const satisfies Record<string, State>;

export const columns = {
	'disabled-input-changed/true': { type: 'disabled-input-changed', disabled: true },
	'disabled-input-changed/false': { type: 'disabled-input-changed', disabled: false },
	'layout-changed': { type: 'layout-changed' },
	'track-measured': { type: 'track-measured', metrics: METRICS },
	'track-measured/fitting': { type: 'track-measured', metrics: FITTING },
	'paginator-clicked/after': { type: 'paginator-clicked', toward: 'after', metrics: METRICS },
	'paginator-clicked/before': { type: 'paginator-clicked', toward: 'before', metrics: METRICS },
	'paginator-pressed': { type: 'paginator-pressed', toward: 'before', primary: true },
	'paginator-pressed/secondary': { type: 'paginator-pressed', toward: 'before', primary: false },
	'hold-elapsed': { type: 'hold-elapsed', hold: 1, metrics: METRICS },
	'hold-elapsed/stale': { type: 'hold-elapsed', hold: 0, metrics: METRICS },
	'hold-released': { type: 'hold-released' },
	'label-focused': { type: 'label-focused', label: 'label', index: 2 },
	'label-activated': { type: 'label-activated', label: 'label' },
	'label-measured/before': { type: 'label-measured', label: { before: px(40), after: px(90) }, metrics: METRICS },
	'label-measured/after': { type: 'label-measured', label: { before: px(500), after: px(560) }, metrics: METRICS },
	'label-measured/visible': { type: 'label-measured', label: { before: px(150), after: px(200) }, metrics: METRICS },
	'label-key-activated': { type: 'label-key-activated', index: 1, selected: false, disabled: false },
	'label-key-activated/selected': { type: 'label-key-activated', index: 1, selected: true, disabled: false },
	'label-key-activated/disabled': { type: 'label-key-activated', index: 1, selected: false, disabled: true },
	'program-scroll': { type: 'program-scroll', position: px(5000), metrics: METRICS },
	destroyed: { type: 'destroyed' },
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
