import type { BrnDrawerCommand, BrnDrawerState, BrnDrawerStep } from './brn-drawer-model';

export type BrnDrawerSnapAnswer = 'allowed' | 'cancelled';

function isSnapChange(command: BrnDrawerCommand): boolean {
	return command.type === 'emit-snap-point-change';
}

export function brnDrawerAsksSnapChange(step: BrnDrawerStep): boolean {
	return step.commands.some(isSnapChange);
}

export function brnDrawerDecided(
	before: BrnDrawerState,
	step: BrnDrawerStep,
	answer: BrnDrawerSnapAnswer,
): BrnDrawerStep {
	if (answer === 'allowed' || before.kind === 'destroyed' || step.state.kind === 'destroyed') {
		return step;
	}
	return {
		state: { ...step.state, snap: before.snap },
		commands: step.commands.filter((command) => !isSnapChange(command)),
	};
}
