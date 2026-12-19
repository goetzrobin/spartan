import { type BrnMenuGraceStep, brnMenuGracePointer } from './brn-menu-grace';
import {
	BRN_MENU_BLOCKED,
	BRN_MENU_NOT_BLOCKED,
	type BrnMenuContext,
	type BrnMenuEvent,
	type BrnMenuGrace,
	type BrnMenuLive,
	type BrnMenuStep,
} from './brn-menu-model';

export function brnMenuGraced<Item>(
	state: BrnMenuLive<Item>,
	step: (grace: BrnMenuGrace<Item>) => BrnMenuGraceStep<Item>,
): BrnMenuStep<Item> {
	if (state.kind !== 'browsing') return { state, commands: [], result: BRN_MENU_NOT_BLOCKED };
	const next = step(state.grace);
	return { state: { ...state, grace: next.grace }, commands: next.commands, result: { blocked: next.blocked } };
}

export function brnMenuPointed<Item>(
	state: BrnMenuLive<Item>,
	event: Extract<BrnMenuEvent<Item>, { type: 'pointer-entered' | 'pointer-moved' }>,
	context: BrnMenuContext,
): BrnMenuStep<Item> {
	return brnMenuGraced(state, (grace) => brnMenuGracePointer(grace, event.point, event.item, context.graceRestMs));
}

export function brnMenuEntered<Item>(
	before: BrnMenuLive<Item>,
	event: Extract<BrnMenuEvent<Item>, { type: 'pointer-entered' }>,
	step: BrnMenuStep<Item>,
): BrnMenuStep<Item> {
	if (step.result.blocked || event.item === null || event.delay <= 0) return step;
	if (before.kind !== 'browsing' || before.motion.kind === 'moved' || step.state.kind !== 'browsing') return step;
	return {
		state: { ...step.state, motion: { kind: 'entry-deferred', item: event.item } },
		commands: step.commands,
		result: BRN_MENU_BLOCKED,
	};
}

export function brnMenuMoved<Item>(
	before: BrnMenuLive<Item>,
	step: BrnMenuStep<Item>,
	item: Item | null,
): BrnMenuStep<Item> {
	if (before.kind !== 'browsing' || before.motion.kind === 'moved' || step.state.kind !== 'browsing') return step;
	const deferred = before.motion.kind === 'entry-deferred' ? before.motion.item : null;
	const rests = item !== null && item === deferred && !step.result.blocked;
	return {
		state: { ...step.state, motion: { kind: 'moved' } },
		commands: rests ? [...step.commands, { type: 'item-rested', item }] : step.commands,
		result: step.result,
	};
}
