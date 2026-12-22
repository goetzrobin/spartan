import { computed, type Signal, signal, untracked } from '@angular/core';

export interface BrnProgramStep<State, Command, Result> {
	readonly state: State;
	readonly commands: readonly Command[];
	readonly result: Result;
}

export type BrnProgramOutcome<Result> =
	{ readonly kind: 'stepped'; readonly result: Result } | { readonly kind: 'queued' } | { readonly kind: 'disposed' };

export interface BrnProgram<State, Event, Result> {
	readonly state: Signal<State>;
	readonly disposed: Signal<boolean>;
	send(event: Event): BrnProgramOutcome<Result>;
	dispose(): void;
}

interface BrnProgramCell<State> {
	readonly state: State;
	readonly disposed: boolean;
}

export interface BrnProgramDefinition<State, Event, Command, Result> {
	readonly initial: State;
	update(state: State, event: Event): BrnProgramStep<State, Command, Result>;
	run(command: Command): void;
}

function throwAll(errors: readonly unknown[]): void {
	if (errors.length === 0) return;
	if (errors.length === 1) throw errors[0];
	throw new AggregateError(
		errors,
		`${errors.length} errors were thrown while a program handled one event. An error stops the commands behind it in the same step, not the events that wait. Fix: read each error in the \`errors\` property.`,
	);
}

export function brnProgram<State, Event, Command, Result>(
	definition: BrnProgramDefinition<State, Event, Command, Result>,
): BrnProgram<State, Event, Result> {
	const cell = signal<BrnProgramCell<State>>({ state: definition.initial, disposed: false });
	const queue: Event[] = [];
	const step = (event: Event, errors: unknown[]): Result => {
		const next = definition.update(untracked(cell).state, event);
		cell.update((current) => ({ ...current, state: next.state }));
		try {
			for (const command of next.commands) definition.run(command);
		} catch (error) {
			errors.push(error);
		}
		return next.result;
	};
	const stepQueued = (errors: unknown[]): void => {
		for (let queued = queue[0]; queued !== undefined && !untracked(cell).disposed; queued = queue[0]) {
			try {
				step(queued, errors);
			} catch (error) {
				errors.push(error);
			}
			queue.shift();
		}
	};
	return {
		state: computed(() => cell().state),
		disposed: computed(() => cell().disposed),
		dispose: () => {
			cell.update((current) => ({ ...current, disposed: true }));
		},
		send: (event) => {
			if (untracked(cell).disposed) return { kind: 'disposed' };
			queue.push(event);
			if (queue.length > 1) return { kind: 'queued' };
			const errors: unknown[] = [];
			try {
				const result = step(event, errors);
				queue.shift();
				stepQueued(errors);
				throwAll(errors);
				return { kind: 'stepped', result };
			} finally {
				queue.length = 0;
			}
		},
	};
}
