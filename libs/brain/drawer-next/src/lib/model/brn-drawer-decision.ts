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
	if (step.state.kind === 'dismissing') {
		return {
			state: {
				kind: 'resting',
				popup: step.state.popup,
				layout: step.state.layout,
				height: step.state.height,
				snap: before.snap,
			},
			commands: step.commands.filter((command) => command.type === 'release-pointer'),
		};
	}
	return {
		state: { ...step.state, snap: before.snap },
		commands: step.commands.filter((command) => !isSnapChange(command)),
	};
}
