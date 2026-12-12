import { type Signal, signal, untracked } from '@angular/core';

export interface BrnProgramStep<State, Command, Result> {
	readonly state: State;
	readonly commands: readonly Command[];
	readonly result: Result;
}

export type BrnProgramOutcome<Result> =
	{ readonly kind: 'stepped'; readonly result: Result } | { readonly kind: 'queued' };

export interface BrnProgram<State, Event, Result> {
	readonly state: Signal<State>;
	send(event: Event): BrnProgramOutcome<Result>;
}

export interface BrnProgramDefinition<State, Event, Command, Result> {
	readonly initial: State;
	update(state: State, event: Event): BrnProgramStep<State, Command, Result>;
	run(command: Command): void;
}

export function brnProgram<State, Event, Command, Result>(
	definition: BrnProgramDefinition<State, Event, Command, Result>,
): BrnProgram<State, Event, Result> {
	const state = signal(definition.initial);
	const queue: Event[] = [];
	const step = (event: Event): Result => {
		const next = definition.update(untracked(state), event);
		state.set(next.state);
		for (const command of next.commands) definition.run(command);
		return next.result;
	};
	return {
		state: state.asReadonly(),
		send: (event) => {
			queue.push(event);
			if (queue.length > 1) return { kind: 'queued' };
			try {
				const result = step(event);
				queue.shift();
				for (let queued = queue[0]; queued !== undefined; queued = queue[0]) {
					step(queued);
					queue.shift();
				}
				return { kind: 'stepped', result };
			} finally {
				queue.length = 0;
			}
		},
	};
}
