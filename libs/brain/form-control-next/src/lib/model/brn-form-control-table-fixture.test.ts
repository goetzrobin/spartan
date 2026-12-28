import type {
	BrnFormControlConfiguring,
	BrnFormControlContext,
	BrnFormControlEvent,
	BrnFormControlReady,
	BrnFormControlState,
	BrnFormControlWrite,
} from './brn-form-control-model';
import { brnOwnerAnswer } from './brn-form-control-owner';
import { nextBrnFormControlState } from './brn-form-control-steps';
import { brnSettingsDisabled } from './brn-form-control-views';

export type TestState = BrnFormControlState<boolean, string, string, string>;
export type TestReady = BrnFormControlReady<boolean, string, string, string>;
export type TestEvent = BrnFormControlEvent<boolean, string, string, string>;

export const FIELD_LABEL = 'field-label';

export const context: BrnFormControlContext<boolean> = {
	touchesOnChange: false,
	equalProposal: 'refused',
	equal: (a, b) => a === b,
	governance: { kind: 'own' },
	start: { kind: 'empty' },
};
export const touching: BrnFormControlContext<boolean> = { ...context, touchesOnChange: true };
export const announcingEqual: BrnFormControlContext<boolean> = { ...context, equalProposal: 'announced' };

export const CHANGE_LISTENER = 'onChange';
export const TOUCH_LISTENER = 'onTouched';
export const LABEL = 'label-1';
export const OTHER_LABEL = 'label-2';
export const PENDING_ID = 1;
const STALE_ID = 7;
const AWAITED_ID = 3;

export const configuring: BrnFormControlConfiguring<boolean, string, string> = {
	kind: 'configuring',
	value: false,
	initialValue: false,
	formWrite: { kind: 'awaited' },
	owner: { kind: 'self' },
	disabledByInput: false,
	disabledByForm: false,
	disabledByGovernor: false,
	disabledByField: false,
	readonly: false,
	fieldReport: { kind: 'none' },
};

const form = { kind: 'form', listener: CHANGE_LISTENER, touchListener: null } as const;
const inputAndForm = { ...form, kind: 'input-and-form' } as const;

export const ready: TestReady = {
	...configuring,
	kind: 'ready',
	touched: false,
	focus: { kind: 'blurred' },
	popup: 'closed',
	pending: { kind: 'none' },
	proposals: 0,
	label: { kind: 'none' },
};

const announcing: Pick<TestReady, 'pending' | 'proposals'> = {
	proposals: PENDING_ID,
	pending: {
		kind: 'announcing',
		id: PENDING_ID,
		value: true,
		reason: 'input-paste',
		cause: 'first',
		settle: null,
		queued: [],
	},
};

export function asked(): void {
	return undefined;
}

type TestReporting = Extract<TestReady['pending'], { readonly kind: 'reporting' }>;

function reporting(change: Partial<TestReporting> = {}): Pick<TestReady, 'pending' | 'proposals' | 'value'> {
	return {
		value: true,
		proposals: PENDING_ID,
		pending: {
			kind: 'reporting',
			id: PENDING_ID,
			value: true,
			settle: asked,
			reported: { kind: 'change', changes: true, touches: false },
			told: { disabled: false, readonly: false, own: false, role: 'own' },
			held: { kind: 'none' },
			queued: [],
			...change,
		},
	};
}

const awaited: Pick<TestReady, 'owner'> = {
	owner: { kind: 'input', answer: { kind: 'awaited', id: AWAITED_ID, value: true } },
};

const RESUMED = { held: { kind: 'none' }, heard: { kind: 'everything' } } as const;
const UNTOLD = { kind: 'only', told: { disabled: false, readonly: false, own: false, role: 'own' } } as const;

const waiting = [
	{ value: true, reason: 'keyboard', cause: 'second', settle: asked },
	{ value: false, reason: 'input-clear', cause: 'third', settle: asked },
] as const;

export const starts = {
	configuring,
	'configuring/input': { ...configuring, owner: { kind: 'input', answer: { kind: 'settled' } } },
	'configuring/form': { ...configuring, owner: form },
	'configuring/input-and-form': { ...configuring, owner: inputAndForm },
	'configuring/awaiting-render': { ...configuring, fieldReport: { kind: 'awaiting-render' } },
	'configuring/form-written': { ...configuring, formWrite: { kind: 'seen' } },
	ready,
	'ready/awaiting-render': { ...ready, fieldReport: { kind: 'awaiting-render' } },
	'ready/form-written': { ...ready, formWrite: { kind: 'seen' } },
	'ready/input': { ...ready, owner: { kind: 'input', answer: { kind: 'settled' } } },
	'ready/form': { ...ready, owner: form },
	'ready/input-and-form': { ...ready, owner: inputAndForm },
	'ready/disabled': { ...ready, disabledByInput: true },
	'ready/readonly': { ...ready, readonly: true },
	'ready/focused': { ...ready, focus: { kind: 'focused', visible: true } },
	'ready/form/focused': {
		...ready,
		owner: { ...form, touchListener: TOUCH_LISTENER },
		focus: { kind: 'focused', visible: true },
	},
	'ready/popup-open': { ...ready, popup: 'open' },
	'ready/focused/popup-open': { ...ready, focus: { kind: 'focused', visible: true }, popup: 'open' },
	'ready/form/focused/popup-open': {
		...ready,
		owner: { ...form, touchListener: TOUCH_LISTENER },
		focus: { kind: 'focused', visible: true },
		popup: 'open',
	},
	'ready/form/disabled': { ...ready, owner: form, disabledByForm: true },
	'ready/disabled/governor': { ...ready, disabledByGovernor: true },
	'ready/disabled/field': { ...ready, disabledByField: true },
	'ready/labelled': { ...ready, label: { kind: 'marked', id: LABEL, generated: true } },
	'ready/announcing': { ...ready, ...announcing },
	'ready/input/announcing': { ...ready, ...announcing, owner: { kind: 'input', answer: { kind: 'settled' } } },
	'ready/form/announcing': { ...ready, ...announcing, owner: form },
	'ready/input-and-form/announcing': {
		...ready,
		...announcing,
		owner: inputAndForm,
	},
	'ready/queued': {
		...ready,
		proposals: PENDING_ID,
		pending: {
			kind: 'announcing',
			id: PENDING_ID,
			value: true,
			reason: 'input-paste',
			cause: 'first',
			settle: null,
			queued: [
				{ value: true, reason: 'keyboard', cause: 'second', settle: null },
				{ value: false, reason: 'input-clear', cause: 'third', settle: null },
			],
		},
	},
	'ready/governing': {
		...ready,
		proposals: PENDING_ID,
		pending: { kind: 'governing', id: PENDING_ID, value: true, settle: null, queued: [] },
	},
	'ready/governing/queued': {
		...ready,
		proposals: PENDING_ID,
		pending: {
			kind: 'governing',
			id: PENDING_ID,
			value: true,
			settle: null,
			queued: [{ value: false, reason: 'keyboard', cause: 'second', settle: null }],
		},
	},
	'ready/form/governing': {
		...ready,
		owner: form,
		proposals: PENDING_ID,
		pending: { kind: 'governing', id: PENDING_ID, value: true, settle: null, queued: [] },
	},
	'ready/announcing/asked': {
		...ready,
		proposals: PENDING_ID,
		pending: {
			kind: 'announcing',
			id: PENDING_ID,
			value: true,
			reason: 'input-paste',
			cause: 'first',
			settle: asked,
			queued: [
				{ value: true, reason: 'keyboard', cause: 'second', settle: asked },
				{ value: false, reason: 'input-clear', cause: 'third', settle: asked },
			],
		},
	},
	'ready/governing/asked': {
		...ready,
		proposals: PENDING_ID,
		pending: {
			kind: 'governing',
			id: PENDING_ID,
			value: true,
			settle: asked,
			queued: [{ value: true, reason: 'keyboard', cause: 'second', settle: asked }],
		},
	},
	'ready/form/reporting': { ...ready, ...reporting(), owner: form },
	'ready/input-and-form/reporting': { ...ready, ...reporting(), owner: inputAndForm },
	'ready/form/reporting/touches': {
		...ready,
		...reporting({ reported: { kind: 'change', changes: true, touches: true } }),
		owner: form,
		touched: true,
	},
	'ready/form/reporting/equal': { ...ready, ...reporting({ reported: { kind: 'equal' } }), owner: form },
	'ready/form/reporting/held': { ...ready, ...reporting({ held: { kind: 'value', value: false } }), owner: form },
	'ready/form/reporting/disabled-since': {
		...ready,
		...reporting(),
		owner: form,
		disabledByForm: true,
	},
	'ready/form/reporting/queued': {
		...ready,
		...reporting({ queued: [{ value: false, reason: 'keyboard', cause: 'second', settle: asked }] }),
		owner: form,
	},
	'ready/form/reporting/held-and-queued': {
		...ready,
		...reporting({
			held: { kind: 'value', value: false },
			queued: [{ value: false, reason: 'keyboard', cause: 'second', settle: asked }],
		}),
		owner: form,
	},

	'ready/resuming': { ...ready, pending: { kind: 'resuming', turn: 'next', ...RESUMED, queued: [] } },
	'ready/resuming/held': {
		...ready,
		pending: { kind: 'resuming', turn: 'next', ...RESUMED, held: { kind: 'value', value: true }, queued: [] },
	},
	'ready/input-and-form/resuming/held': {
		...ready,
		owner: inputAndForm,
		pending: { kind: 'resuming', turn: 'next', ...RESUMED, held: { kind: 'value', value: true }, queued: [] },
	},
	'ready/resuming/untold': {
		...ready,
		disabledByForm: true,
		readonly: true,
		pending: { kind: 'resuming', turn: 'next', ...RESUMED, heard: UNTOLD, queued: [] },
	},
	'ready/resuming/untold-readonly': {
		...ready,
		disabledByForm: true,
		readonly: true,
		pending: {
			kind: 'resuming',
			turn: 'next',
			...RESUMED,
			heard: { kind: 'only', told: { disabled: true, readonly: false, own: true, role: 'own' } },
			queued: [],
		},
	},
	'ready/resuming/queued': {
		...ready,
		pending: { kind: 'resuming', turn: 'next', ...RESUMED, queued: waiting },
	},
	'ready/resuming/answering': {
		...ready,
		pending: { kind: 'resuming', turn: 'answering', ...RESUMED, queued: waiting },
	},
	'ready/resuming/answering-same': {
		...ready,
		pending: { kind: 'resuming', turn: 'answering', ...RESUMED, queued: [...waiting].reverse() },
	},

	'ready/input/awaiting-answer': { ...ready, ...awaited },
	'ready/input/announcing/awaiting-answer': {
		...ready,
		...awaited,
		proposals: PENDING_ID,
		pending: {
			kind: 'announcing',
			id: PENDING_ID,
			value: false,
			reason: 'input-paste',
			cause: 'first',
			settle: null,
			queued: [],
		},
	},
	'ready/input/queued/awaiting-answer': {
		...ready,
		...awaited,
		proposals: PENDING_ID,
		pending: {
			kind: 'announcing',
			id: PENDING_ID,
			value: false,
			reason: 'input-paste',
			cause: 'first',
			settle: null,
			queued: [
				{ value: true, reason: 'keyboard', cause: 'second', settle: null },
				{ value: false, reason: 'input-clear', cause: 'third', settle: null },
			],
		},
	},
	destroyed: { kind: 'destroyed' },
} satisfies Record<string, TestState>;

export type Row = keyof typeof starts;

export const columns = {
	'value-input-changed': { type: 'value-input-changed', value: true },
	'value-input-changed/same': { type: 'value-input-changed', value: false },
	'value-input-changed/undefined': { type: 'value-input-changed', value: undefined },
	'default-value-input-changed': { type: 'default-value-input-changed', value: true },
	'disabled-input-changed': { type: 'disabled-input-changed', disabled: true },
	'disabled-input-changed/off': { type: 'disabled-input-changed', disabled: false },
	'governor-disabled-changed': { type: 'governor-disabled-changed', disabled: true },
	'governor-disabled-changed/off': { type: 'governor-disabled-changed', disabled: false },
	'field-disabled-changed': { type: 'field-disabled-changed', disabled: true },
	'field-disabled-changed/off': { type: 'field-disabled-changed', disabled: false },
	'readonly-input-changed': { type: 'readonly-input-changed', readonly: true },
	'readonly-input-changed/off': { type: 'readonly-input-changed', readonly: false },
	'id-input-changed': { type: 'id-input-changed' },
	initialised: { type: 'initialised' },
	'initialised/start': { type: 'initialised' },
	'start-changed': { type: 'start-changed' },
	'start-changed/start': { type: 'start-changed' },
	rendered: { type: 'rendered' },
	'label-resolved': {
		type: 'label-resolved',
		label: { elementId: '', fallbackId: LABEL },
		fieldLabelId: FIELD_LABEL,
	},
	'label-resolved/other': {
		type: 'label-resolved',
		label: { elementId: OTHER_LABEL, fallbackId: LABEL },
		fieldLabelId: FIELD_LABEL,
	},
	'label-resolved/field': {
		type: 'label-resolved',
		label: { elementId: FIELD_LABEL, fallbackId: LABEL },
		fieldLabelId: FIELD_LABEL,
	},
	'label-resolved/none': { type: 'label-resolved', label: null, fieldLabelId: FIELD_LABEL },
	'form-value-written': { type: 'form-value-written', value: true },
	'form-disabled-changed': { type: 'form-disabled-changed', disabled: true },
	'form-disabled-changed/off': { type: 'form-disabled-changed', disabled: false },
	'form-change-registered': { type: 'form-change-registered', listener: CHANGE_LISTENER },
	'form-touch-registered': { type: 'form-touch-registered', listener: TOUCH_LISTENER },
	'change-proposed': { type: 'change-proposed', value: true, reason: 'input-change', cause: 'click', settle: null },
	'change-proposed/same': { type: 'change-proposed', value: false, reason: 'none', cause: 'program', settle: null },
	'change-proposed/same-announced': {
		type: 'change-proposed',
		value: false,
		reason: 'none',
		cause: 'program',
		settle: null,
	},
	'change-proposed/same-reported': {
		type: 'change-proposed',
		value: false,
		reason: 'none',
		cause: 'program',
		settle: asked,
	},
	'change-proposed/item-press': {
		type: 'change-proposed',
		value: true,
		reason: 'item-press',
		cause: 'click',
		settle: null,
	},
	'change-proposed/clear-press': {
		type: 'change-proposed',
		value: true,
		reason: 'clear-press',
		cause: 'click',
		settle: null,
	},
	'change-proposed/escape-key': {
		type: 'change-proposed',
		value: true,
		reason: 'escape-key',
		cause: 'key',
		settle: null,
	},
	'change-proposed/chip-remove-press': {
		type: 'change-proposed',
		value: true,
		reason: 'chip-remove-press',
		cause: 'click',
		settle: null,
	},
	'change-proposed/asked': {
		type: 'change-proposed',
		value: true,
		reason: 'input-change',
		cause: 'click',
		settle: asked,
	},
	'change-proposed/same/asked': {
		type: 'change-proposed',
		value: false,
		reason: 'none',
		cause: 'program',
		settle: asked,
	},
	'change-canceled': { type: 'change-canceled', id: PENDING_ID },
	'change-canceled/stale': { type: 'change-canceled', id: STALE_ID },
	'change-announced': { type: 'change-announced', id: PENDING_ID },
	'change-announced/stale': { type: 'change-announced', id: STALE_ID },
	'change-governed': { type: 'change-governed', id: PENDING_ID, outcome: 'emitted' },
	'change-governed/vetoed': { type: 'change-governed', id: PENDING_ID, outcome: 'refused' },
	'change-governed/repeated': { type: 'change-governed', id: PENDING_ID, outcome: 'repeated' },
	'change-governed/equal': { type: 'change-governed', id: PENDING_ID, outcome: 'equal' },
	'change-governed/stale': { type: 'change-governed', id: STALE_ID, outcome: 'emitted' },
	'change-governed/failed': { type: 'change-governed', id: PENDING_ID, outcome: 'failed' },
	'change-governed/destroyed': { type: 'change-governed', id: PENDING_ID, outcome: 'destroyed' },
	'change-reported': { type: 'change-reported', id: PENDING_ID, write: 'written' },
	'change-reported/failed': { type: 'change-reported', id: PENDING_ID, write: 'failed' },
	'change-reported/stale': { type: 'change-reported', id: STALE_ID, write: 'written' },
	'queue-resumed': { type: 'queue-resumed' },
	'waiting-change-due': { type: 'waiting-change-due' },
	'held-write-released': { type: 'held-write-released' },
	'program-value-set': { type: 'program-value-set', value: true },
	focused: { type: 'focused', visible: true },
	'focused/pointer': { type: 'focused', visible: false },
	blurred: { type: 'blurred' },
	'focus-lost': { type: 'focus-lost' },
	'popup-opened': { type: 'popup-opened' },
	'popup-closed': { type: 'popup-closed', reason: 'item-press' },
	'popup-closed/escape-key': { type: 'popup-closed', reason: 'escape-key' },
	'popup-closed/outside-press': { type: 'popup-closed', reason: 'outside-press' },
	'popup-closed/focus-out': { type: 'popup-closed', reason: 'focus-out' },
	'field-render-passed': { type: 'field-render-passed' },
	'field-render-passed/start': { type: 'field-render-passed' },
	'owner-render-passed': { type: 'owner-render-passed', id: AWAITED_ID },
	'owner-render-passed/stale': { type: 'owner-render-passed', id: STALE_ID },
	destroyed: { type: 'destroyed' },
} satisfies Record<string, TestEvent>;

export type ColumnName = keyof typeof columns;

function featureOf(state: TestReady): string | null {
	if (state.pending.kind === 'resuming' && state.pending.heard.kind === 'only') {
		const disabledTold = state.pending.heard.told.disabled === brnSettingsDisabled(state);
		return disabledTold ? 'resuming/untold-readonly' : 'resuming/untold';
	}
	if (state.pending.kind === 'reporting' && state.disabledByForm) return 'reporting/disabled-since';
	if (state.disabledByGovernor) return 'disabled/governor';
	if (state.disabledByField) return 'disabled/field';
	if (brnSettingsDisabled(state)) return 'disabled';
	if (state.readonly) return 'readonly';
	if (state.focus.kind === 'focused') return 'focused';
	if (state.label.kind === 'marked') return 'labelled';
	switch (state.pending.kind) {
		case 'resuming': {
			if (state.pending.held.kind === 'value') return 'resuming/held';
			const [first] = state.pending.queued;
			if (first === undefined) return 'resuming';
			if (state.pending.turn === 'next') return 'resuming/queued';
			return first.value ? 'resuming/answering' : 'resuming/answering-same';
		}
		case 'none': {
			return state.fieldReport.kind === 'awaiting-render' ? 'awaiting-render' : null;
		}
		case 'announcing': {
			if (state.pending.settle !== null) return 'announcing/asked';
			return state.pending.queued.length > 0 ? 'queued' : 'announcing';
		}
		case 'governing': {
			if (state.pending.settle !== null) return 'governing/asked';
			return state.pending.queued.length > 0 ? 'governing/queued' : 'governing';
		}
		case 'reporting': {
			if (state.pending.held.kind === 'value')
				return state.pending.queued.length > 0 ? 'reporting/held-and-queued' : 'reporting/held';
			if (state.pending.queued.length > 0) return 'reporting/queued';
			if (state.pending.reported.kind === 'equal') return 'reporting/equal';
			return state.pending.reported.touches ? 'reporting/touches' : 'reporting';
		}
	}
}

export function rowOf(state: TestState): string {
	switch (state.kind) {
		case 'destroyed': {
			return state.kind;
		}
		case 'configuring': {
			return [
				state.kind,
				...(state.owner.kind === 'self' ? [] : [state.owner.kind]),
				...(state.formWrite.kind === 'seen' ? ['form-written'] : []),
				...(state.fieldReport.kind === 'none' ? [] : [state.fieldReport.kind]),
			].join('/');
		}
		case 'ready': {
			const feature = featureOf(state);
			return [
				state.kind,
				...(state.owner.kind === 'self' ? [] : [state.owner.kind]),
				...(state.formWrite.kind === 'seen' ? ['form-written'] : []),
				...(feature === null ? [] : [feature]),
				...(state.popup === 'open' ? ['popup-open'] : []),
				...(brnOwnerAnswer(state.owner).kind === 'awaited' ? ['awaiting-answer'] : []),
			].join('/');
		}
	}
}

function changes(before: TestState, after: TestState): Record<string, unknown> {
	if (before.kind !== after.kind) return { ...after };
	const was: Record<string, unknown> = { ...before };
	return Object.fromEntries(
		Object.entries(after).filter(([key, value]) => JSON.stringify(was[key]) !== JSON.stringify(value)),
	);
}

function columnContext(column: ColumnName, under: BrnFormControlContext<boolean>): BrnFormControlContext<boolean> {
	if (column === 'change-proposed/same-announced') return { ...under, equalProposal: 'announced' };
	if (column.endsWith('/start')) {
		return { ...under, start: { kind: 'instead-of-empty', empty: false, value: true } };
	}
	return column === 'change-proposed/same-reported' ? { ...under, equalProposal: 'reported' } : under;
}

export function governedStart(state: TestState): TestState {
	if (state.kind !== 'ready') return state;
	const { pending } = state;
	if (pending.kind === 'reporting') {
		return { ...state, pending: { ...pending, told: { ...pending.told, role: 'governed' } } };
	}
	if (pending.kind !== 'resuming' || pending.heard.kind !== 'only') return state;
	const heard = { ...pending.heard, told: { ...pending.heard.told, role: 'governed' } } as const;
	return { ...state, pending: { ...pending, heard } };
}

export function outcomeOf(
	row: Row,
	column: ColumnName,
	under: BrnFormControlContext<boolean> = context,
	before: TestState = starts[row],
): string {
	const step = nextBrnFormControlState(before, columns[column] as TestEvent, columnContext(column, under));
	return [
		rowOf(step.state),
		step.result.decision,
		JSON.stringify(changes(before, step.state)),
		JSON.stringify(step.commands),
	].join(' | ');
}

type TestStep = ReturnType<typeof nextBrnFormControlState<boolean, string, string, string>>;
type TestCommand = TestStep['commands'][number];

const BETWEEN_STEPS = new Set<TestCommand['type']>(['release-held-write', 'resume-queue', 'answer-waiting-change']);

function answersTo(command: TestCommand, write: BrnFormControlWrite): readonly TestEvent[] {
	if (command.type === 'report-change') return [{ type: 'change-reported', id: command.id, write }];
	if (command.type === 'release-held-write') return [{ type: 'held-write-released' }];
	if (command.type === 'resume-queue') return [{ type: 'queue-resumed' }];
	return command.type === 'answer-waiting-change' ? [{ type: 'waiting-change-due' }] : [];
}

function stepped(
	step: TestStep,
	events: readonly TestEvent[],
	under: BrnFormControlContext<boolean>,
	write: BrnFormControlWrite,
): TestStep {
	const [event, ...later] = events;
	if (event === undefined) return step;
	const next = nextBrnFormControlState(step.state, event, under);
	const answers = next.commands.flatMap((command) => answersTo(command, write));
	const seen = next.commands.filter(({ type }) => !BETWEEN_STEPS.has(type));
	return stepped({ ...next, commands: [...step.commands, ...seen] }, [...later, ...answers], under, write);
}

export function reportedAfter(
	state: TestState,
	event: TestEvent,
	under: BrnFormControlContext<boolean>,
	write: BrnFormControlWrite = 'written',
): TestStep {
	return stepped({ state, commands: [], result: { decision: 'ignored' } }, [event], under, write);
}
