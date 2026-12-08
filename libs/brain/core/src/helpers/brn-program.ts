import { type Signal, signal, untracked } from '@angular/core';

export interface BrnProgramStep<State, Command> {
	readonly state: State;
	readonly commands: readonly Command[];
}

export interface BrnProgram<State, Event, Command> {
	readonly state: Signal<State>;
	send(event: Event): readonly Command[];
}

export interface BrnProgramDefinition<State, Event, Command> {
	readonly initial: State;
	update(state: State, event: Event): BrnProgramStep<State, Command>;
	run(command: Command): void;
}

export function brnProgram<State, Event, Command>(
	definition: BrnProgramDefinition<State, Event, Command>,
): BrnProgram<State, Event, Command> {
	const state = signal(definition.initial);
	return {
		state: state.asReadonly(),
		send: (event) => {
			const step = definition.update(untracked(state), event);
			state.set(step.state);
			for (const command of step.commands) definition.run(command);
			return step.commands;
		},
	};
}
