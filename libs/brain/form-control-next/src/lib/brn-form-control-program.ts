import { untracked } from '@angular/core';
import { type BrnProgram, brnProgram } from '@spartan-ng/brain/core';
import { type BrnFormControlRunTarget, brnRunFormControlCommand } from './brn-form-control-runner';
import { brnFormControlContext } from './brn-form-control-signals';
import type {
	BrnFormControlOptions,
	BrnFormControlProgramCommand,
	BrnFormControlProgramEvent,
	BrnFormControlProgramState,
} from './brn-form-control-token';
import {
	type BrnFormControlGovernance,
	type BrnFormControlResult,
	brnInitialFormControlState,
} from './model/brn-form-control-model';
import { nextBrnFormControlState } from './model/brn-form-control-steps';

type Program<Value> = BrnProgram<
	BrnFormControlProgramState<Value>,
	BrnFormControlProgramEvent<Value>,
	BrnFormControlResult
>;

export function brnFormControlProgram<Value>(
	options: BrnFormControlOptions<Value>,
	governance: () => BrnFormControlGovernance<Value>,
	target: (send: BrnFormControlRunTarget<Value>['send']) => BrnFormControlRunTarget<Value>,
): Program<Value> {
	const program: Program<Value> = brnProgram<
		BrnFormControlProgramState<Value>,
		BrnFormControlProgramEvent<Value>,
		BrnFormControlProgramCommand<Value>,
		BrnFormControlResult
	>({
		initial: brnInitialFormControlState(options.empty),
		update: (state, event) =>
			nextBrnFormControlState(
				state,
				event,
				untracked(() => brnFormControlContext(options, governance)),
			),
		run: (command) => {
			brnRunFormControlCommand(
				command,
				target((event) => {
					program.send(event);
				}),
			);
		},
	});
	return program;
}
