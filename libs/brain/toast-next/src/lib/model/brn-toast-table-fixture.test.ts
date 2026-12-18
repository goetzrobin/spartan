import { brnMs, brnPx } from '@spartan-ng/brain/core';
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
	'toast-closed': { type: 'toast-closed', id: 'a', at },
	'toast-closed/all': { type: 'toast-closed', id: null, at },
	'promise-settled': { type: 'promise-settled', id: 'a', outcome: 'success', changes: {}, timeout: null, at },
	'enter-finished': { type: 'enter-finished', id: 'a' },
	'exit-finished': { type: 'exit-finished', id: 'a', at },
	'toast-measured': { type: 'toast-measured', id: 'a', height: brnPx(48) },
	'viewport-pointer-entered': { type: 'viewport-pointer-entered', at },
	'viewport-pointer-left': { type: 'viewport-pointer-left', at },
	'viewport-focus-entered': { type: 'viewport-focus-entered', at },
	'viewport-focus-left': { type: 'viewport-focus-left', at },
	'window-blurred': { type: 'window-blurred', at },
	'window-focused': { type: 'window-focused', at },
	'outside-touched': { type: 'outside-touched', at },
	'timer-elapsed': { type: 'timer-elapsed', token: 1, at },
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
			const flags = [presenceOf(state.pointer, 'H'), presenceOf(state.focus, 'F'), state.windowFocused ? '' : 'B'].join(
				'',
			);
			const toasts = state.toasts.map(
				(toast) => `${toast.id}:${toast.phase}:${timerOf(toast.timer)}:${toast.height}:u${toast.updateKey}`,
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
				return `focus:${command.closed ?? 'all'}`;
			case 'await-enter':
				return `enter:${command.id}`;
			case 'await-exit':
				return `exit:${command.id}`;
		}
	});
	return `${describeState(step.state)} | [${commands.join(', ')}]`;
}

export function outcomeOf(row: Row, column: ColumnName): string {
	return describeStep(brnToastUpdate(rows[row](), columns[column], context));
}
