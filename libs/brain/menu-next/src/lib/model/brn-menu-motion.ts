import { type BrnMenuGraceStep, brnMenuGracePointer } from './brn-menu-grace';
import {
	BRN_MENU_BLOCKED,
	BRN_MENU_DEFERRED,
	BRN_MENU_FREE,
	type BrnMenuContext,
	type BrnMenuEvent,
	type BrnMenuGrace,
	type BrnMenuHoverTiming,
	type BrnMenuLive,
	type BrnMenuPointerMotion,
	type BrnMenuStep,
} from './brn-menu-model';

export function brnMenuGraced<Item>(
	state: BrnMenuLive<Item>,
	step: (grace: BrnMenuGrace<Item>) => BrnMenuGraceStep<Item>,
): BrnMenuStep<Item> {
	if (state.kind !== 'browsing') return { state, commands: [], result: BRN_MENU_FREE };
	const next = step(state.grace);
	return {
		state: { ...state, grace: next.grace },
		commands: next.commands,
		result: next.blocked ? BRN_MENU_BLOCKED : BRN_MENU_FREE,
	};
}

export function brnMenuPointed<Item>(
	state: BrnMenuLive<Item>,
	event: Extract<BrnMenuEvent<Item>, { type: 'pointer-entered' | 'pointer-moved' }>,
	context: BrnMenuContext,
): BrnMenuStep<Item> {
	return brnMenuGraced(state, (grace) => brnMenuGracePointer(grace, event.point, event.item, context.graceRestMs));
}

function defers<Item>(before: BrnMenuLive<Item>, step: BrnMenuStep<Item>, hover: BrnMenuHoverTiming): boolean {
	if (hover === 'immediate' || before.kind !== 'browsing' || step.state.kind !== 'browsing') return false;
	return before.motion.kind !== 'moved';
}

function settled<Item>(motion: BrnMenuPointerMotion<Item>): BrnMenuPointerMotion<Item> {
	switch (motion.kind) {
		case 'entry-deferred': {
			return { kind: 'unmoved' };
		}
		case 'unmoved':
		case 'moved': {
			return motion;
		}
	}
}

export function brnMenuEntered<Item>(
	before: BrnMenuLive<Item>,
	event: Extract<BrnMenuEvent<Item>, { type: 'pointer-entered' }>,
	step: BrnMenuStep<Item>,
): BrnMenuStep<Item> {
	const item = event.item;
	if (step.result.pointer !== 'free' || item === null) return step;
	if (step.state.kind === 'browsing' && defers(before, step, event.hover)) {
		return {
			state: { ...step.state, motion: { kind: 'entry-deferred', item } },
			commands: step.commands,
			result: BRN_MENU_DEFERRED,
		};
	}
	const state = step.state.kind === 'browsing' ? { ...step.state, motion: settled(step.state.motion) } : step.state;
	return { state, commands: [...step.commands, { type: 'item-rested', item }], result: step.result };
}

export function brnMenuMoved<Item>(
	before: BrnMenuLive<Item>,
	step: BrnMenuStep<Item>,
	item: Item | null,
): BrnMenuStep<Item> {
	if (before.kind !== 'browsing' || before.motion.kind === 'moved' || step.state.kind !== 'browsing') return step;
	const deferred = before.motion.kind === 'entry-deferred' ? before.motion.item : null;
	const rests = item !== null && item === deferred && step.result.pointer === 'free';
	return {
		state: { ...step.state, motion: { kind: 'moved' } },
		commands: rests ? [...step.commands, { type: 'item-rested', item }] : step.commands,
		result: step.result,
	};
}

export function brnMenuHovered<Item>(
	before: BrnMenuLive<Item>,
	step: BrnMenuStep<Item>,
	item: Item | null,
): BrnMenuStep<Item> {
	if (before.kind !== 'browsing' || item === null || before.highlighted === item) return step;
	if (step.result.pointer !== 'free') return step;
	const siblings = before.items.filter((other) => other !== item);
	if (siblings.length === 0) return step;
	return { ...step, commands: [...step.commands, { type: 'siblings-hovered', items: siblings }] };
}
