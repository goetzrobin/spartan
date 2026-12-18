import { brnMs, brnPx } from '@spartan-ng/brain/core/pure';
import type {
	BrnToastChanges,
	BrnToastCommand,
	BrnToastContext,
	BrnToastEntry,
	BrnToastEvent,
	BrnToastState,
} from './brn-toast-model';
import { brnInitialToastState } from './brn-toast-model';
import { brnToastUpdate } from './brn-toast-steps';

interface PendingTimer {
	readonly token: number;
	readonly due: number;
}

export interface ToastHarness {
	readonly context: { timeout: number; limit: number };
	state(): BrnToastState<unknown>;
	now(): number;
	commands(): readonly BrnToastCommand[];
	notified(): readonly string[];
	send(event: BrnToastEvent<unknown>): void;
	add(id: string, changes?: BrnToastChanges<unknown>): void;
	update(id: string, changes: BrnToastChanges<unknown>): void;
	close(id?: string | null): void;
	remove(id: string): void;
	measure(id: string, height: number): void;
	pause(): void;
	resume(): void;
	advance(ms: number): void;
	jump(ms: number): void;
	toast(id: string): BrnToastEntry<unknown> | undefined;
	ending(id: string): boolean;
	ids(): readonly string[];
	contextValue(): BrnToastContext;
}

export function toastHarness(options: { timeout?: number; limit?: number } = {}): ToastHarness {
	const box = {
		state: brnInitialToastState<unknown>(true),
		now: 0,
		timers: [] as PendingTimer[],
		commands: [] as BrnToastCommand[],
		notified: [] as string[],
	};
	const context = { timeout: options.timeout ?? 0, limit: options.limit ?? 3 };
	const contextValue = (): BrnToastContext => ({ timeout: brnMs(context.timeout), limit: context.limit });
	const at = () => brnMs(box.now);
	const run = (command: BrnToastCommand) => {
		box.commands.push(command);
		switch (command.type) {
			case 'start-timer':
				box.timers.push({ token: command.token, due: box.now + command.delay });
				return;
			case 'cancel-timer':
				box.timers = box.timers.filter((timer) => timer.token !== command.token);
				return;
			case 'notify':
				box.notified.push(command.id);
				return;
			case 'derive-update':
				send({
					type: 'toast-derived',
					id: command.id,
					basis: command.toast.updateKey,
					derive: command.derive,
					...command.derive(command.toast),
					at: at(),
				});
				return;
			case 'manage-focus':
			case 'focus-toast':
			case 'restore-origin':
			case 'await-enter':
			case 'measure-toast':
			case 'await-exit':
				return;
		}
	};
	const send = (event: BrnToastEvent<unknown>) => {
		const step = brnToastUpdate(box.state, event, contextValue());
		box.state = step.state;
		step.commands.forEach(run);
	};
	const list = () => (box.state.kind === 'live' ? box.state.toasts : []);
	const toast = (id: string) => list().find((entry) => entry.id === id);
	return {
		context,
		state: () => box.state,
		now: () => box.now,
		commands: () => box.commands,
		notified: () => box.notified,
		send,
		add: (id, changes = {}) => send({ type: 'toast-added', id, changes, at: at() }),
		update: (id, { timeout, ...changes }) =>
			send({
				type: 'toast-updated',
				id,
				changes,
				timeout: timeout === undefined ? { kind: 'kept' } : { kind: 'set', timeout },
				at: at(),
			}),
		close: (id = null) => send({ type: 'toast-closed', id, at: at() }),
		remove: (id) => send({ type: 'exit-finished', id, at: at() }),
		measure: (id, height) => send({ type: 'toast-measured', id, height: brnPx(height) }),
		pause: () => send({ type: 'viewport-pointer-entered', at: at() }),
		resume: () => send({ type: 'viewport-pointer-left', at: at() }),
		advance: (ms) => {
			const target = box.now + ms;
			for (;;) {
				const next = box.timers.filter((timer) => timer.due <= target).sort((a, b) => a.due - b.due)[0];
				if (next === undefined) break;
				box.timers = box.timers.filter((timer) => timer !== next);
				box.now = next.due;
				send({ type: 'timer-elapsed', token: next.token, at: at() });
			}
			box.now = target;
		},
		jump: (ms) => {
			box.now += ms;
		},
		toast,
		ending: (id) => toast(id)?.phase === 'ending',
		ids: () => list().map((entry) => entry.id),
		contextValue,
	};
}
