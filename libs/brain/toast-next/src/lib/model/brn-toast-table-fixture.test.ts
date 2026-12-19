import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import type {
	BrnToastContext,
	BrnToastEvent,
	BrnToastPresence,
	BrnToastState,
	BrnToastStep,
	BrnToastTimer,
} from './brn-toast-model';
import { brnInitialToastState } from './brn-toast-model';
import { brnToastUpdate } from './brn-toast-steps';
import { move, press, release } from './brn-toast-swipe-fixture.test';

export const context: BrnToastContext = { timeout: brnMs(0), limit: 3 };
const at = brnMs(1000);

function seed(events: readonly BrnToastEvent<unknown>[]): BrnToastState<unknown> {
	return events.reduce(
		(state, event) => brnToastUpdate(state, event, context).state,
		brnInitialToastState<unknown>(true),
	);
}

const added: BrnToastEvent<unknown> = { type: 'toast-added', id: 'a', changes: { timeout: brnMs(5000) }, at: brnMs(0) };

export const rows = {
	empty: () => seed([]),
	running: () => seed([added]),
	paused: () => seed([added, { type: 'viewport-pointer-entered', at: brnMs(400) }]),
	released: () =>
		seed([added, { type: 'viewport-pointer-entered', at: brnMs(400) }, { type: 'outside-touched', at: brnMs(600) }]),
	leaving: () =>
		seed([
			added,
			{ type: 'toast-added', id: 'z', changes: { timeout: brnMs(5000) }, at: brnMs(100) },
			{ type: 'viewport-pointer-entered', at: brnMs(400) },
			{ type: 'toast-closed', id: 'z', at: brnMs(500) },
			{ type: 'viewport-pointer-left', at: brnMs(600) },
		]),
	open: () => seed([added, { type: 'enter-finished', id: 'a' }]),
	blurred: () => seed([added, { type: 'window-blurred', at: brnMs(300) }]),
	expired: () => seed([added, { type: 'window-blurred', at: brnMs(9000) }]),
	ending: () => seed([added, { type: 'toast-closed', id: 'a', at: brnMs(500) }]),
	swiping: () =>
		seed([
			added,
			{ type: 'toast-swiped', id: 'a', swipe: press(0, 0), directions: ['down'], at: brnMs(100) },
			{ type: 'toast-swiped', id: 'a', swipe: move(0, 1, 0, 1), directions: ['down'], at: brnMs(110) },
			{ type: 'toast-swiped', id: 'a', swipe: move(0, 60, 0, 59), directions: ['down'], at: brnMs(120) },
		]),
	touching: () =>
		seed([
			added,
			{ type: 'viewport-pointer-entered', at: brnMs(100) },
			{ type: 'viewport-touch-started', at: brnMs(150) },
			{ type: 'viewport-pointer-left', at: brnMs(200) },
		]),
	closeFocused: () => seed([added, { type: 'close-focus-changed', id: 'a', focus: 'focused' }]),
	destroyed: () => seed([added, { type: 'destroyed' }]),
} satisfies Record<string, () => BrnToastState<unknown>>;

export type Row = keyof typeof rows;

export const columns = {
	'toast-added': { type: 'toast-added', id: 'b', changes: { timeout: brnMs(3000) }, at },
	'toast-added/same-id': { type: 'toast-added', id: 'a', changes: { title: 'again' }, at },
	'toast-updated': { type: 'toast-updated', id: 'a', changes: { title: 'changed' }, timeout: { kind: 'kept' }, at },
	'toast-updated/timeout': {
		type: 'toast-updated',
		id: 'a',
		changes: {},
		timeout: { kind: 'set', timeout: brnMs(2000) },
		at,
	},
	'toast-update-requested': {
		type: 'toast-update-requested',
		id: 'a',
		derive: () => ({ changes: { title: 'derived' }, timeout: { kind: 'kept' } }),
	},
	'toast-derived': {
		type: 'toast-derived',
		id: 'a',
		basis: 0,
		derive: () => ({ changes: { title: 'derived' }, timeout: { kind: 'kept' } }),
		changes: { title: 'derived' },
		timeout: { kind: 'kept' },
		at,
	},
	'toast-derived/stale': {
		type: 'toast-derived',
		id: 'a',
		basis: 7,
		derive: () => ({ changes: { title: 'derived' }, timeout: { kind: 'kept' } }),
		changes: { title: 'stale' },
		timeout: { kind: 'kept' },
		at,
	},
	'toast-closed': { type: 'toast-closed', id: 'a', at },
	'toast-closed/all': { type: 'toast-closed', id: null, at },
	'promise-settled': { type: 'promise-settled', id: 'a', outcome: 'success', changes: {}, timeout: null, at },
	'enter-finished': { type: 'enter-finished', id: 'a' },
	'exit-finished': { type: 'exit-finished', id: 'a', at },
	'toast-measured': { type: 'toast-measured', id: 'a', height: brnPx(48) },
	'close-focus-changed/focused': { type: 'close-focus-changed', id: 'a', focus: 'focused' },
	'close-focus-changed/unfocused': { type: 'close-focus-changed', id: 'a', focus: 'unfocused' },
	'viewport-pointer-entered': { type: 'viewport-pointer-entered', at },
	'viewport-pointer-left': { type: 'viewport-pointer-left', at },
	'viewport-focus-entered': { type: 'viewport-focus-entered', at },
	'viewport-focus-left': { type: 'viewport-focus-left', at },
	'viewport-touch-started': { type: 'viewport-touch-started', at },
	'touch-released': { type: 'touch-released', at },
	'window-blurred': { type: 'window-blurred', at },
	'window-focused': { type: 'window-focused', at },
	'outside-touched': { type: 'outside-touched', at },
	'guard-entered/viewport': { type: 'guard-entered', from: 'viewport' },
	'guard-entered/elsewhere': { type: 'guard-entered', from: 'elsewhere' },
	'timer-elapsed': { type: 'timer-elapsed', token: 1, at },
	'toast-swiped/press': { type: 'toast-swiped', id: 'a', swipe: press(0, 0, 2), directions: ['down'], at },
	'toast-swiped/move': { type: 'toast-swiped', id: 'a', swipe: move(0, 70, 0, 10), directions: ['down'], at },
	'toast-swiped/release': { type: 'toast-swiped', id: 'a', swipe: release(), directions: ['down'], at },
	'toast-swiped/cancel': {
		type: 'toast-swiped',
		id: 'a',
		swipe: { type: 'pointer-cancelled', pointerId: 1 },
		directions: ['down'],
		at,
	},
	destroyed: { type: 'destroyed' },
} satisfies Record<string, BrnToastEvent<unknown>>;

export type ColumnName = keyof typeof columns;

function timerOf(timer: BrnToastTimer): string {
	switch (timer.kind) {
		case 'none':
			return '-';
		case 'running':
			return `run#${timer.token}:${timer.remaining}`;
		case 'stopped':
			return `stop:${timer.remaining}`;
		case 'expired-while-stopped':
			return `expired:${timer.delay}`;
	}
}

function swipeOf(kind: 'idle' | 'tracking' | 'dismissed'): string {
	return kind === 'idle' ? '' : `:${kind}`;
}

function presenceOf(presence: BrnToastPresence, letter: string): string {
	switch (presence) {
		case 'outside':
			return '';
		case 'inside':
			return letter;
		case 'inside-released':
			return letter.toLowerCase();
		case 'leaving':
			return `${letter}>`;
	}
}

export function describeState(state: BrnToastState<unknown>): string {
	switch (state.kind) {
		case 'destroyed':
			return 'destroyed';
		case 'live': {
			const flags = [
				presenceOf(state.pointer, 'H'),
				presenceOf(state.focus, 'F'),
				state.windowFocused ? '' : 'B',
				state.touch === 'pressing' ? 'T' : '',
			].join('');
			const toasts = state.toasts.map(
				(toast) =>
					`${toast.id}:${toast.phase}:${timerOf(toast.timer)}:${toast.height}:u${toast.updateKey}${swipeOf(toast.swipe.kind)}${toast.closeFocus === 'focused' ? ':cf' : ''}`,
			);
			return `live[${flags}] ${toasts.join(' ') || 'none'}`;
		}
	}
}

export function describeStep(step: BrnToastStep<unknown>): string {
	const commands = step.commands.map((command) => {
		switch (command.type) {
			case 'start-timer':
				return `start#${command.token}:${command.delay}`;
			case 'cancel-timer':
				return `cancel#${command.token}`;
			case 'notify':
				return `notify:${command.id}`;
			case 'manage-focus':
				return `focus:${command.closed ?? 'all'}${command.candidates.length > 0 ? `>${command.candidates.join('>')}` : ''}`;
			case 'focus-toast':
				return `focus-toast:${command.id}`;
			case 'restore-origin':
				return 'restore-origin';
			case 'derive-update':
				return `derive:${command.id}`;
			case 'await-enter':
				return `enter:${command.id}`;
			case 'measure-toast':
				return `measure:${command.id}`;
			case 'await-exit':
				return `exit:${command.id}`;
		}
	});
	return `${describeState(step.state)} | [${commands.join(', ')}]`;
}

export function outcomeOf(row: Row, column: ColumnName): string {
	return describeStep(brnToastUpdate(rows[row](), columns[column], context));
}
