import { brnPx } from '@spartan-ng/brain/core/pure';
import { describe, expect, it } from 'vitest';
import { nextBrnDrawerKeyboardState } from './brn-drawer-keyboard';
import {
	type BrnDrawerKeyboardContext,
	type BrnDrawerKeyboardEvent,
	type BrnDrawerKeyboardState,
	brnInitialDrawerKeyboardState,
} from './brn-drawer-keyboard-model';
import type { BrnDrawerKeyboardViewportReading } from './brn-drawer-keyboard-viewport';

type El = 'root' | 'input' | 'other' | 'scroller';
type Event = BrnDrawerKeyboardEvent<El>;
type State = BrnDrawerKeyboardState<El>;

const context: BrnDrawerKeyboardContext = { open: true, modal: true, nestedOpen: false, android: false };
const closedContext: BrnDrawerKeyboardContext = { ...context, open: false };
const origin = { x: brnPx(0), y: brnPx(0) };
const keyboard: BrnDrawerKeyboardViewportReading = {
	kind: 'available',
	scale: 1,
	layoutHeight: brnPx(800),
	layoutWidth: brnPx(400),
	visualHeight: brnPx(500),
	visualTop: brnPx(0),
	smallViewportHeight: brnPx(800),
};
const style = { opacity: '', transform: '', transition: '' };
const baseline = {
	overflowAnchor: '',
	paddingBottom: '',
	scrollPaddingBottom: '',
	computedPaddingBottom: brnPx(0),
	computedScrollPaddingBottom: brnPx(0),
};

function after(events: readonly Event[], within = context): State {
	return events.reduce(
		(state, event) => nextBrnDrawerKeyboardState(state, event, within).state,
		brnInitialDrawerKeyboardState<El>(),
	);
}

const sessionRead: Event = {
	type: 'session-read',
	layoutHeight: brnPx(800),
	layoutWidth: brnPx(400),
	active: null,
};
const baseSettled: Event = { type: 'base-settled', scroll: origin };
const startedPending: readonly Event[] = [{ type: 'opened' }, { type: 'viewport-attached', root: 'root' }, sessionRead];
const started: readonly Event[] = [...startedPending, baseSettled];
const focused: Event = { type: 'focus-entered', field: 'input', viewport: keyboard };

type Row =
	| 'inactive'
	| 'inactive/rooted'
	| 'closed: inactive'
	| 'closed: inactive/rooted'
	| 'starting'
	| 'active'
	| 'active/field'
	| 'active/touch-pressed'
	| 'active/field/base-pending'
	| 'inactive/closed-before-base';

const rows: Record<Row, State> = {
	inactive: brnInitialDrawerKeyboardState(),
	'inactive/rooted': after([{ type: 'viewport-attached', root: 'root' }], closedContext),
	'closed: inactive': brnInitialDrawerKeyboardState(),
	'closed: inactive/rooted': after([{ type: 'viewport-attached', root: 'root' }], closedContext),
	starting: after(startedPending.slice(0, 2)),
	active: after(started),
	'active/field': after([...started, focused]),
	'active/touch-pressed': after([...started, { type: 'touch-started', x: brnPx(10), y: brnPx(10) }]),
	'active/field/base-pending': after([...startedPending, focused]),
	'inactive/closed-before-base': after([...startedPending, { type: 'closed' }]),
};

const columns = {
	opened: { type: 'opened' },
	closed: { type: 'closed' },
	'provider-destroyed': { type: 'provider-destroyed' },
	'viewport-attached': { type: 'viewport-attached', root: 'root' },
	'viewport-attached/other-root': { type: 'viewport-attached', root: 'other' },
	'viewport-detached': { type: 'viewport-detached' },
	'session-read': sessionRead,
	'session-read/focused-field': { ...sessionRead, active: 'input' } as Event,
	'base-settled': { type: 'base-settled', scroll: { x: brnPx(0), y: brnPx(25) } },
	focused: { type: 'focused', target: 'input' },
	'focus-entered': focused,
	'focus-entered/outside': { type: 'focus-entered', field: null, viewport: keyboard },
	'focus-left': { type: 'focus-left', related: { kind: 'none' }, viewport: keyboard },
	'focus-left/to-field': {
		type: 'focus-left',
		related: { kind: 'field', field: 'other', top: brnPx(600), bottom: brnPx(640), style },
		viewport: keyboard,
	},
	'viewport-changed': { type: 'viewport-changed', active: null },
	'viewport-changed/focused-field': { type: 'viewport-changed', active: 'input' },
	'page-scrolled': { type: 'page-scrolled', scroll: { x: brnPx(0), y: brnPx(40) }, viewport: keyboard },
	'pointer-pressed': { type: 'pointer-pressed' },
	'frame-elapsed': { type: 'frame-elapsed' },
	'realign-elapsed': { type: 'realign-elapsed' },
	'page-measured': { type: 'page-measured', contained: true, scroll: origin, viewport: keyboard },
	'viewport-measured': { type: 'viewport-measured', viewport: keyboard },
	'scroller-measured': {
		type: 'scroller-measured',
		viewport: { top: brnPx(0), bottom: brnPx(500), resizing: false },
		scroller: { kind: 'found', scroller: 'scroller', top: brnPx(300), bottom: brnPx(720), baseline },
	},
	'scroll-measured': {
		type: 'scroll-measured',
		scroller: 'scroller',
		band: { top: brnPx(300), bottom: brnPx(500), resizing: false },
		reading: {
			scrollTop: brnPx(0),
			scrollHeight: brnPx(1200),
			clientHeight: brnPx(420),
			fieldTop: brnPx(650),
			fieldBottom: brnPx(690),
		},
	},
	'touch-started': { type: 'touch-started', x: brnPx(10), y: brnPx(10) },
	'touch-moved': { type: 'touch-moved', x: brnPx(40), y: brnPx(10) },
	'touch-ended': {
		type: 'touch-ended',
		tap: {
			kind: 'field',
			focus: 'input',
			click: 'input',
			contained: true,
			point: { x: brnPx(10), y: brnPx(10) },
			pinched: false,
			focused: false,
			visualViewport: true,
			viewport: keyboard,
		},
	},
	'touch-cancelled': { type: 'touch-cancelled' },
	'tap-focus-timer-elapsed': { type: 'tap-focus-timer-elapsed' },
} satisfies Record<string, Event>;

type Column = keyof typeof columns;

function label(state: State): string {
	switch (state.kind) {
		case 'inactive': {
			return state.root === null ? 'inactive' : 'inactive/rooted';
		}
		case 'starting': {
			return 'starting';
		}
		case 'active': {
			const parts = [
				'active',
				state.field === null ? '' : 'field',
				state.touch.kind === 'none' ? '' : `touch-${state.touch.kind}`,
				state.base.kind === 'pending' ? 'base-pending' : '',
			];
			return parts.filter(Boolean).join('/');
		}
	}
}

function outcome(row: Row, event: Event): string {
	const next = nextBrnDrawerKeyboardState(rows[row], event, row.startsWith('closed: ') ? closedContext : context);
	return `${label(next.state)} | ${next.commands.map((command) => command.type).join(' ')}`;
}

const table: Record<Row, Record<Column, string>> = {
	inactive: {
		opened: 'inactive | ',
		closed: 'inactive | ',
		'provider-destroyed': 'inactive | ',
		'viewport-attached': 'starting | read-session',
		'viewport-attached/other-root': 'starting | read-session',
		'viewport-detached': 'inactive | ',
		'session-read': 'inactive | ',
		'session-read/focused-field': 'inactive | ',
		'base-settled': 'inactive | ',
		focused: 'inactive | ',
		'focus-entered': 'inactive | ',
		'focus-entered/outside': 'inactive | ',
		'focus-left': 'inactive | ',
		'focus-left/to-field': 'inactive | ',
		'viewport-changed': 'inactive | ',
		'viewport-changed/focused-field': 'inactive | ',
		'page-scrolled': 'inactive | ',
		'pointer-pressed': 'inactive | ',
		'frame-elapsed': 'inactive | ',
		'realign-elapsed': 'inactive | ',
		'page-measured': 'inactive | ',
		'viewport-measured': 'inactive | ',
		'scroller-measured': 'inactive | ',
		'scroll-measured': 'inactive | ',
		'touch-started': 'inactive | ',
		'touch-moved': 'inactive | ',
		'touch-ended': 'inactive | ',
		'touch-cancelled': 'inactive | ',
		'tap-focus-timer-elapsed': 'inactive | ',
	},
	'inactive/rooted': {
		opened: 'starting | read-session',
		closed: 'inactive/rooted | ',
		'provider-destroyed': 'inactive | ',
		'viewport-attached': 'starting | read-session',
		'viewport-attached/other-root': 'starting | read-session',
		'viewport-detached': 'inactive | ',
		'session-read': 'inactive/rooted | ',
		'session-read/focused-field': 'inactive/rooted | ',
		'base-settled': 'inactive/rooted | ',
		focused: 'inactive/rooted | ',
		'focus-entered': 'inactive/rooted | ',
		'focus-entered/outside': 'inactive/rooted | ',
		'focus-left': 'inactive/rooted | ',
		'focus-left/to-field': 'inactive/rooted | ',
		'viewport-changed': 'inactive/rooted | ',
		'viewport-changed/focused-field': 'inactive/rooted | ',
		'page-scrolled': 'inactive/rooted | ',
		'pointer-pressed': 'inactive/rooted | ',
		'frame-elapsed': 'inactive/rooted | ',
		'realign-elapsed': 'inactive/rooted | ',
		'page-measured': 'inactive/rooted | ',
		'viewport-measured': 'inactive/rooted | ',
		'scroller-measured': 'inactive/rooted | ',
		'scroll-measured': 'inactive/rooted | ',
		'touch-started': 'inactive/rooted | ',
		'touch-moved': 'inactive/rooted | ',
		'touch-ended': 'inactive/rooted | ',
		'touch-cancelled': 'inactive/rooted | ',
		'tap-focus-timer-elapsed': 'inactive/rooted | ',
	},
	'closed: inactive': {
		opened: 'inactive | ',
		closed: 'inactive | ',
		'provider-destroyed': 'inactive | ',
		'viewport-attached': 'inactive/rooted | ',
		'viewport-attached/other-root': 'inactive/rooted | ',
		'viewport-detached': 'inactive | ',
		'session-read': 'inactive | ',
		'session-read/focused-field': 'inactive | ',
		'base-settled': 'inactive | ',
		focused: 'inactive | ',
		'focus-entered': 'inactive | ',
		'focus-entered/outside': 'inactive | ',
		'focus-left': 'inactive | ',
		'focus-left/to-field': 'inactive | ',
		'viewport-changed': 'inactive | ',
		'viewport-changed/focused-field': 'inactive | ',
		'page-scrolled': 'inactive | ',
		'pointer-pressed': 'inactive | ',
		'frame-elapsed': 'inactive | ',
		'realign-elapsed': 'inactive | ',
		'page-measured': 'inactive | ',
		'viewport-measured': 'inactive | ',
		'scroller-measured': 'inactive | ',
		'scroll-measured': 'inactive | ',
		'touch-started': 'inactive | ',
		'touch-moved': 'inactive | ',
		'touch-ended': 'inactive | ',
		'touch-cancelled': 'inactive | ',
		'tap-focus-timer-elapsed': 'inactive | ',
	},
	'closed: inactive/rooted': {
		opened: 'starting | read-session',
		closed: 'inactive/rooted | ',
		'provider-destroyed': 'inactive | ',
		'viewport-attached': 'inactive/rooted | ',
		'viewport-attached/other-root': 'inactive/rooted | ',
		'viewport-detached': 'inactive | ',
		'session-read': 'inactive/rooted | ',
		'session-read/focused-field': 'inactive/rooted | ',
		'base-settled': 'inactive/rooted | ',
		focused: 'inactive/rooted | ',
		'focus-entered': 'inactive/rooted | ',
		'focus-entered/outside': 'inactive/rooted | ',
		'focus-left': 'inactive/rooted | ',
		'focus-left/to-field': 'inactive/rooted | ',
		'viewport-changed': 'inactive/rooted | ',
		'viewport-changed/focused-field': 'inactive/rooted | ',
		'page-scrolled': 'inactive/rooted | ',
		'pointer-pressed': 'inactive/rooted | ',
		'frame-elapsed': 'inactive/rooted | ',
		'realign-elapsed': 'inactive/rooted | ',
		'page-measured': 'inactive/rooted | ',
		'viewport-measured': 'inactive/rooted | ',
		'scroller-measured': 'inactive/rooted | ',
		'scroll-measured': 'inactive/rooted | ',
		'touch-started': 'inactive/rooted | ',
		'touch-moved': 'inactive/rooted | ',
		'touch-ended': 'inactive/rooted | ',
		'touch-cancelled': 'inactive/rooted | ',
		'tap-focus-timer-elapsed': 'inactive/rooted | ',
	},
	starting: {
		opened: 'starting | ',
		closed: 'inactive/rooted | ',
		'provider-destroyed': 'inactive | ',
		'viewport-attached': 'starting | read-session',
		'viewport-attached/other-root': 'starting | read-session',
		'viewport-detached': 'inactive | ',
		'session-read': 'active/base-pending | listen settle-base',
		'session-read/focused-field': 'active/field/base-pending | listen settle-base request-frame',
		'base-settled': 'starting | ',
		focused: 'starting | ',
		'focus-entered': 'starting | ',
		'focus-entered/outside': 'starting | ',
		'focus-left': 'starting | ',
		'focus-left/to-field': 'starting | ',
		'viewport-changed': 'starting | ',
		'viewport-changed/focused-field': 'starting | ',
		'page-scrolled': 'starting | ',
		'pointer-pressed': 'starting | ',
		'frame-elapsed': 'starting | ',
		'realign-elapsed': 'starting | ',
		'page-measured': 'starting | ',
		'viewport-measured': 'starting | ',
		'scroller-measured': 'starting | ',
		'scroll-measured': 'starting | ',
		'touch-started': 'starting | ',
		'touch-moved': 'starting | ',
		'touch-ended': 'starting | ',
		'touch-cancelled': 'starting | ',
		'tap-focus-timer-elapsed': 'starting | ',
	},
	active: {
		opened: 'active | ',
		closed: 'inactive/rooted | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'provider-destroyed': 'inactive | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'viewport-attached': 'active | ',
		'viewport-attached/other-root':
			'starting | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset read-session',
		'viewport-detached': 'inactive | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'session-read': 'active | ',
		'session-read/focused-field': 'active | ',
		'base-settled': 'active | ',
		focused: 'active | ',
		'focus-entered': 'active/field | start-realign request-frame',
		'focus-entered/outside': 'active | cancel-realign request-frame',
		'focus-left': 'active | cancel-realign request-frame',
		'focus-left/to-field': 'active/field | override-geometry request-frame',
		'viewport-changed': 'active | ',
		'viewport-changed/focused-field': 'active/field | request-frame',
		'page-scrolled': 'active | ',
		'pointer-pressed': 'active | cancel-realign',
		'frame-elapsed': 'active | set-inset',
		'realign-elapsed': 'active | set-inset',
		'page-measured': 'active | set-inset',
		'viewport-measured': 'active | set-inset',
		'scroller-measured': 'active | set-inset',
		'scroll-measured': 'active | ',
		'touch-started': 'active/touch-pressed | ',
		'touch-moved': 'active | ',
		'touch-ended': 'active | ',
		'touch-cancelled': 'active | ',
		'tap-focus-timer-elapsed': 'active | ',
	},
	'active/field': {
		opened: 'active/field | ',
		closed: 'inactive/rooted | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'provider-destroyed': 'inactive | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'viewport-attached': 'active/field | ',
		'viewport-attached/other-root':
			'starting | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset read-session',
		'viewport-detached': 'inactive | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'session-read': 'active/field | ',
		'session-read/focused-field': 'active/field | ',
		'base-settled': 'active/field | ',
		focused: 'active/field | ',
		'focus-entered': 'active/field | start-realign request-frame',
		'focus-entered/outside': 'active | cancel-realign request-frame',
		'focus-left': 'active | cancel-realign request-frame',
		'focus-left/to-field': 'active/field | override-geometry request-frame',
		'viewport-changed': 'active/field | request-frame',
		'viewport-changed/focused-field': 'active/field | request-frame',
		'page-scrolled': 'active/field | scroll-window request-frame',
		'pointer-pressed': 'active/field | cancel-frame cancel-realign',
		'frame-elapsed': 'active/field | measure-page',
		'realign-elapsed': 'active/field | start-realign measure-page',
		'page-measured': 'active/field | measure-viewport',
		'viewport-measured': 'active/field | set-inset measure-scroller',
		'scroller-measured': 'active/field | apply-slack measure-scroll',
		'scroll-measured': 'active/field | request-frame',
		'touch-started': 'active/field/touch-pressed | ',
		'touch-moved': 'active/field | ',
		'touch-ended': 'active/field | ',
		'touch-cancelled': 'active/field | ',
		'tap-focus-timer-elapsed': 'active/field | ',
	},
	'active/touch-pressed': {
		opened: 'active/touch-pressed | ',
		closed: 'inactive/rooted | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'provider-destroyed': 'inactive | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'viewport-attached': 'active/touch-pressed | ',
		'viewport-attached/other-root':
			'starting | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset read-session',
		'viewport-detached': 'inactive | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'session-read': 'active/touch-pressed | ',
		'session-read/focused-field': 'active/touch-pressed | ',
		'base-settled': 'active/touch-pressed | ',
		focused: 'active/touch-pressed | ',
		'focus-entered': 'active/field/touch-pressed | start-realign request-frame',
		'focus-entered/outside': 'active/touch-pressed | cancel-realign request-frame',
		'focus-left': 'active/touch-pressed | cancel-realign request-frame',
		'focus-left/to-field': 'active/field/touch-pressed | override-geometry request-frame',
		'viewport-changed': 'active/touch-pressed | ',
		'viewport-changed/focused-field': 'active/field/touch-pressed | request-frame',
		'page-scrolled': 'active/touch-pressed | ',
		'pointer-pressed': 'active/touch-pressed | cancel-realign',
		'frame-elapsed': 'active/touch-pressed | set-inset',
		'realign-elapsed': 'active/touch-pressed | set-inset',
		'page-measured': 'active/touch-pressed | set-inset',
		'viewport-measured': 'active/touch-pressed | set-inset',
		'scroller-measured': 'active/touch-pressed | set-inset',
		'scroll-measured': 'active/touch-pressed | ',
		'touch-started': 'active/touch-pressed | ',
		'touch-moved': 'active/touch-moved | ',
		'touch-ended': 'active | focus-without-scroll dispatch-click restore-focus-options start-tap-focus-timer',
		'touch-cancelled': 'active | ',
		'tap-focus-timer-elapsed': 'active/touch-pressed | ',
	},
	'active/field/base-pending': {
		opened: 'active/field/base-pending | ',
		closed: 'inactive/rooted | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'provider-destroyed': 'inactive | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'viewport-attached': 'active/field/base-pending | ',
		'viewport-attached/other-root':
			'starting | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset read-session',
		'viewport-detached': 'inactive | unlisten cancel-frame cancel-realign cancel-tap-focus-timer remove-inset',
		'session-read': 'active/field/base-pending | ',
		'session-read/focused-field': 'active/field/base-pending | ',
		'base-settled': 'active/field | ',
		focused: 'active/field/base-pending | ',
		'focus-entered': 'active/field/base-pending | start-realign request-frame',
		'focus-entered/outside': 'active/base-pending | cancel-realign request-frame',
		'focus-left': 'active/base-pending | cancel-realign request-frame',
		'focus-left/to-field': 'active/field/base-pending | override-geometry request-frame',
		'viewport-changed': 'active/field/base-pending | request-frame',
		'viewport-changed/focused-field': 'active/field/base-pending | request-frame',
		'page-scrolled': 'active/field/base-pending | ',
		'pointer-pressed': 'active/field/base-pending | cancel-frame cancel-realign',
		'frame-elapsed': 'active/field/base-pending | measure-page',
		'realign-elapsed': 'active/field/base-pending | start-realign measure-page',
		'page-measured': 'active/field/base-pending | measure-viewport',
		'viewport-measured': 'active/field/base-pending | set-inset measure-scroller',
		'scroller-measured': 'active/field/base-pending | apply-slack measure-scroll',
		'scroll-measured': 'active/field/base-pending | request-frame',
		'touch-started': 'active/field/touch-pressed/base-pending | ',
		'touch-moved': 'active/field/base-pending | ',
		'touch-ended': 'active/field/base-pending | ',
		'touch-cancelled': 'active/field/base-pending | ',
		'tap-focus-timer-elapsed': 'active/field/base-pending | ',
	},
	'inactive/closed-before-base': {
		opened: 'starting | read-session',
		closed: 'inactive/rooted | ',
		'provider-destroyed': 'inactive | ',
		'viewport-attached': 'starting | read-session',
		'viewport-attached/other-root': 'starting | read-session',
		'viewport-detached': 'inactive | ',
		'session-read': 'inactive/rooted | ',
		'session-read/focused-field': 'inactive/rooted | ',
		'base-settled': 'inactive/rooted | ',
		focused: 'inactive/rooted | ',
		'focus-entered': 'inactive/rooted | ',
		'focus-entered/outside': 'inactive/rooted | ',
		'focus-left': 'inactive/rooted | ',
		'focus-left/to-field': 'inactive/rooted | ',
		'viewport-changed': 'inactive/rooted | ',
		'viewport-changed/focused-field': 'inactive/rooted | ',
		'page-scrolled': 'inactive/rooted | ',
		'pointer-pressed': 'inactive/rooted | ',
		'frame-elapsed': 'inactive/rooted | ',
		'realign-elapsed': 'inactive/rooted | ',
		'page-measured': 'inactive/rooted | ',
		'viewport-measured': 'inactive/rooted | ',
		'scroller-measured': 'inactive/rooted | ',
		'scroll-measured': 'inactive/rooted | ',
		'touch-started': 'inactive/rooted | ',
		'touch-moved': 'inactive/rooted | ',
		'touch-ended': 'inactive/rooted | ',
		'touch-cancelled': 'inactive/rooted | ',
		'tap-focus-timer-elapsed': 'inactive/rooted | ',
	},
};

describe('brn drawer virtual keyboard transition table', () => {
	for (const row of Object.keys(rows) as Row[]) {
		for (const column of Object.keys(columns) as Column[]) {
			it(`${row} x ${column}`, () => {
				expect(outcome(row, columns[column])).toBe(table[row][column]);
			});
		}
	}

	it('lists every state kind and every event type', () => {
		const kinds = new Set(Object.values(rows).map((state) => state.kind));
		const types = new Set(Object.values(columns).map((event) => event.type));
		expect([...kinds].sort()).toEqual(['active', 'inactive', 'starting']);
		expect(types.size).toBe(24);
	});
});
