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

const FITTING_WIDE: BrnTabsPagingMetrics = { view: px(300), content: px(340), host: px(360), direction: 'ltr' };

const RESTING: Extract<State, { kind: 'resting' }> = {
	...brnInitialTabsPagingState(),
	kind: 'resting',
	mode: 'paginated',
	max: px(700),
	distance: px(100),
};
const HOLDING: Extract<State, { kind: 'holding' }> = { ...RESTING, kind: 'holding', toward: 'after', holds: 1 };

export const rows = {
	resting: RESTING,
	'resting/start': { ...RESTING, distance: px(0) },
	'resting/disabled': { ...RESTING, mode: 'disabled' },
	'resting/fitting': { ...RESTING, mode: 'fitting', distance: px(0) },
	holding: HOLDING,
	'holding/near-end': { ...HOLDING, distance: px(650) },
	destroyed: { ...RESTING, kind: 'destroyed' },
} as const satisfies Record<string, State>;

export const columns = {
	'disabled-input-changed/true': { type: 'disabled-input-changed', disabled: true },
	'disabled-input-changed/false': { type: 'disabled-input-changed', disabled: false },
	'layout-changed': { type: 'layout-changed' },
	'track-rendered': { type: 'track-rendered' },
	'program-measure': { type: 'program-measure' },
	'track-measured': { type: 'track-measured', metrics: METRICS },
	'track-measured/fitting': { type: 'track-measured', metrics: FITTING },
	'track-measured/unmeasured': { type: 'track-measured', metrics: null },
	'paginator-clicked/after': { type: 'paginator-clicked', toward: 'after', metrics: METRICS },
	'paginator-clicked/before': { type: 'paginator-clicked', toward: 'before', metrics: METRICS },
	'paginator-clicked/unmeasured': { type: 'paginator-clicked', toward: 'after', metrics: null },
	'paginator-pressed': { type: 'paginator-pressed', toward: 'before', primary: true },
	'paginator-pressed/secondary': { type: 'paginator-pressed', toward: 'before', primary: false },
	'paginator-released': { type: 'paginator-released' },
	'pointer-ended': { type: 'pointer-ended', hold: 1 },
	'pointer-ended/stale': { type: 'pointer-ended', hold: 0 },
	'pointer-left': { type: 'pointer-left' },
	'hold-elapsed': { type: 'hold-elapsed', hold: 1, metrics: METRICS },
	'hold-elapsed/stale': { type: 'hold-elapsed', hold: 0, metrics: METRICS },
	'hold-elapsed/unmeasured': { type: 'hold-elapsed', hold: 1, metrics: null },
	'label-focused': { type: 'label-focused', label: 'label', index: 2 },
	'active-label-changed': { type: 'active-label-changed', label: 'label' },
	'label-measured/before': { type: 'label-measured', label: { before: px(40), after: px(90) }, metrics: METRICS },
	'label-measured/after': { type: 'label-measured', label: { before: px(500), after: px(560) }, metrics: METRICS },
	'label-measured/visible': { type: 'label-measured', label: { before: px(150), after: px(200) }, metrics: METRICS },
	'label-measured/fitting': {
		type: 'label-measured',
		label: { before: px(300), after: px(340) },
		metrics: FITTING_WIDE,
	},
	'label-measured/unmeasured': { type: 'label-measured', label: null, metrics: null },
	'label-measured/detached': { type: 'label-measured', label: null, metrics: METRICS },
	'label-key-activated': { type: 'label-key-activated', index: 1 },
	'program-page': { type: 'program-page', toward: 'after', metrics: METRICS },
	'program-page/unmeasured': { type: 'program-page', toward: 'after', metrics: null },
	'program-hold-stop': { type: 'program-hold-stop' },
	'program-scroll': { type: 'program-scroll', target: { kind: 'position', position: px(5000) }, metrics: METRICS },
	'program-scroll/fitting': {
		type: 'program-scroll',
		target: { kind: 'position', position: px(5000) },
		metrics: FITTING_WIDE,
	},
	'program-scroll/start': { type: 'program-scroll', target: { kind: 'start' }, metrics: METRICS },
	'program-scroll/end': { type: 'program-scroll', target: { kind: 'end' }, metrics: METRICS },
	'program-scroll/nowhere': { type: 'program-scroll', target: { kind: 'nowhere' }, metrics: METRICS },
	'program-scroll/unmeasured': {
		type: 'program-scroll',
		target: { kind: 'position', position: px(5000) },
		metrics: null,
	},
	'program-reveal': { type: 'program-reveal', label: 'label' },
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
