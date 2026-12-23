import { assertInInjectionContext, computed, type Signal, signal, untracked } from '@angular/core';
import { BRN_PROGRAM_DEFAULTS, type BrnProgramConfig, injectBrnProgramConfig } from './brn-program-config';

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

function loopError(limit: keyof BrnProgramConfig, reached: string): Error {
	const message = `A program did not come to rest after ${reached}. The answer to each event sends the next one, for example a handler that opens on close and closes on open, or a long list is worked off one entry at a time. The events that still waited were dropped, so what the program belongs to may stay in the middle of a change until it is created again. Fix: stop sending an event from the handler of the change that it causes, or raise \`${limit}\` with \`provideBrnProgramConfig\` in the injector that creates the program when the work does come to an end.`;
	return Object.assign(new Error(message), { name: 'BrnProgramLoopError' });
}

function inInjectionContext(): boolean {
	try {
		assertInInjectionContext(brnProgram);
		return true;
	} catch {
		return false;
	}
}

type BrnProgramAttempt<Result> = { kind: 'stepped'; result: Result } | { kind: 'failed'; error: unknown };

function thrownTogether(errors: readonly unknown[]): unknown {
	if (errors.length === 1) return errors[0];
	return new AggregateError(
		errors,
		`${errors.length} errors were thrown while a program handled one event. An error stops the commands behind it in the same step. The events that wait are still handled, unless this program was disposed or stopped by its own limit. Fix: read each error in the \`errors\` property.`,
	);
}

export function brnProgram<State, Event, Command, Result>(
	definition: BrnProgramDefinition<State, Event, Command, Result>,
): BrnProgram<State, Event, Result> {
	const { roundLimit, eventLimit } = inInjectionContext() ? injectBrnProgramConfig() : BRN_PROGRAM_DEFAULTS;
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
	const attempt = (event: Event, errors: unknown[]): BrnProgramAttempt<Result> => {
		try {
			return { kind: 'stepped', result: step(event, errors) };
		} catch (error) {
			return { kind: 'failed', error };
		}
	};
	const stepQueued = (errors: unknown[]): void => {
		let events = 1;
		for (let round = 1; queue.length > 0; round++) {
			const waiting = [...queue];
			for (const queued of waiting) {
				if (untracked(cell).disposed) return;
				if (round > roundLimit) {
					errors.push(loopError('roundLimit', `${roundLimit} rounds of events that followed from one event`));
					return;
				}
				if (events >= eventLimit) {
					errors.push(loopError('eventLimit', `it handled ${eventLimit} events for one event`));
					return;
				}
				events++;
				const next = attempt(queued, errors);
				if (next.kind === 'failed') errors.push(next.error);
			}
			queue.splice(0, waiting.length);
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
				const first = attempt(event, errors);
				queue.shift();
				stepQueued(errors);
				if (first.kind === 'failed') throw thrownTogether([first.error, ...errors]);
				if (errors.length > 0) throw thrownTogether(errors);
				return first;
			} finally {
				queue.length = 0;
			}
		},
	};
}
