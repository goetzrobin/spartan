import type { BrnUnhighlightCause } from '@spartan-ng/brain/core/pure';
import { brnMenuFocusItems, brnMenuFocusWithout } from './brn-menu-focus-state';
import { type BrnMenuGraceStep, brnMenuGracePointer } from './brn-menu-grace';
import {
	BRN_MENU_BLOCKED,
	BRN_MENU_DEFERRED,
	BRN_MENU_FOCUS,
	BRN_MENU_FREE,
	BRN_MENU_HIGHLIGHT,
	type BrnMenuContext,
	type BrnMenuEvent,
	type BrnMenuGrace,
	type BrnMenuHoverTiming,
	type BrnMenuLive,
	type BrnMenuPointerMotion,
	type BrnMenuStepCommand,
	type BrnMenuStepped,
} from './brn-menu-model';

export function brnMenuGraced<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	step: (grace: BrnMenuGrace<Item>) => BrnMenuGraceStep<Item>,
): BrnMenuStepped<Item, Input> {
	if (state.kind !== 'browsing') return { state, commands: [], focus: null, result: BRN_MENU_FREE };
	const next = step(state.grace);
	return {
		state: { ...state, grace: next.grace },
		commands: next.commands,
		focus: null,
		result: next.blocked ? BRN_MENU_BLOCKED : BRN_MENU_FREE,
	};
}

export function brnMenuPointed<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	event: Extract<BrnMenuEvent<Item, Input>, { type: 'pointer-entered' | 'pointer-moved' }>,
	context: BrnMenuContext,
): BrnMenuStepped<Item, Input> {
	return brnMenuGraced(state, (grace) => brnMenuGracePointer(grace, event.point, event.item, context.graceRestMs));
}

function defers<Item, Input>(
	before: BrnMenuLive<Item, Input>,
	step: BrnMenuStepped<Item, Input>,
	hover: BrnMenuHoverTiming,
): boolean {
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

export function brnMenuEntered<Item, Input>(
	before: BrnMenuLive<Item, Input>,
	event: Extract<BrnMenuEvent<Item, Input>, { type: 'pointer-entered' }>,
	step: BrnMenuStepped<Item, Input>,
): BrnMenuStepped<Item, Input> {
	const item = event.item;
	if (step.result.pointer !== 'free' || item === null) return step;
	if (step.state.kind === 'browsing' && defers(before, step, event.hover)) {
		return {
			...step,
			state: { ...step.state, motion: { kind: 'entry-deferred', item } },
			result: BRN_MENU_DEFERRED,
		};
	}
	const state = step.state.kind === 'browsing' ? { ...step.state, motion: settled(step.state.motion) } : step.state;
	return { ...step, state, commands: [...step.commands, { type: 'item-rested', item }] };
}

export function brnMenuMoved<Item, Input>(
	before: BrnMenuLive<Item, Input>,
	step: BrnMenuStepped<Item, Input>,
	item: Item | null,
): BrnMenuStepped<Item, Input> {
	if (before.kind !== 'browsing' || step.state.kind !== 'browsing') return step;
	const over = step.result.pointer === 'free' ? item : null;
	const deferred = before.motion.kind === 'entry-deferred' ? before.motion.item : null;
	const rests = item !== null && item === deferred && step.result.pointer === 'free';
	if (before.motion.kind === 'moved' && before.motion.over === over) return step;
	return {
		...step,
		state: { ...step.state, motion: { kind: 'moved', over } },
		commands: rests ? [...step.commands, { type: 'item-rested', item }] : step.commands,
	};
}

export function brnMenuMotionWithout<Item>(motion: BrnMenuPointerMotion<Item>, item: Item): BrnMenuPointerMotion<Item> {
	switch (motion.kind) {
		case 'entry-deferred': {
			return motion.item === item ? { kind: 'unmoved' } : motion;
		}
		case 'moved': {
			return motion.over === item ? { kind: 'moved', over: null } : motion;
		}
		case 'unmoved': {
			return motion;
		}
	}
}

export function brnMenuUnregistered<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	item: Item,
): BrnMenuLive<Item, Input> {
	const next = { ...state, focus: brnMenuFocusWithout(state.focus, item) };
	return next.kind === 'browsing' ? { ...next, motion: brnMenuMotionWithout(next.motion, item) } : next;
}

export function brnMenuPointerGone<Item, Input>(
	step: BrnMenuStepped<Item, Input>,
	item: Item | null,
): BrnMenuStepped<Item, Input> {
	const state = step.state;
	if (state.kind !== 'browsing' || state.motion.kind !== 'moved' || state.motion.over === null) return step;
	if (item !== null && state.motion.over !== item) return step;
	return { ...step, state: { ...state, motion: { kind: 'moved', over: null } } };
}

function brnMenuUnhighlightCause<Item, Input>(state: BrnMenuLive<Item, Input>, item: Item): BrnUnhighlightCause {
	if (state.kind !== 'browsing') return 'moved-away';
	const motion = state.motion;
	switch (motion.kind) {
		case 'moved': {
			return motion.over === item ? 'pointer-on-sibling' : 'moved-away';
		}
		case 'unmoved':
		case 'entry-deferred': {
			return 'moved-away';
		}
	}
}

export function brnMenuUnhighlighted<Item, Input>(
	state: BrnMenuLive<Item, Input>,
	item: Item,
): readonly BrnMenuStepCommand<Item>[] {
	const items = brnMenuFocusItems(state.focus).filter((other) => other !== item);
	if (items.length === 0) return [];
	return [{ type: 'items-unhighlighted', items, cause: brnMenuUnhighlightCause(state, item) }];
}

/**
 * A free pointer move onto an item that may take focus and is not highlighted yet asks the item to focus itself:
 * the result is `focus` and the state keeps the request until an item reports a focus. Under virtual focus the
 * result is `highlight`, on the highlighted item too.
 */
export function brnMenuMovedFocus<Item, Input>(
	step: BrnMenuStepped<Item, Input>,
	event: Extract<BrnMenuEvent<Item, Input>, { type: 'pointer-moved' }>,
): BrnMenuStepped<Item, Input> {
	const state = step.state;
	if (state.kind === 'destroyed') return step;
	const item = event.item;
	const takes = item !== null && event.focusable && step.result.pointer === 'free';
	const focus = state.focus;
	switch (focus.kind) {
		case 'virtual': {
			return takes ? { ...step, result: BRN_MENU_HIGHLIGHT } : step;
		}
		case 'roving': {
			const focuses = takes && focus.highlighted !== item;
			const pending = focus.focusing;
			const unchanged = focuses ? pending?.item === item && pending.reason === 'pointer' : pending === null;
			const focusing = focuses ? { item, reason: 'pointer' as const } : null;
			return {
				...step,
				state: unchanged ? state : { ...state, focus: { ...focus, focusing } },
				result: focuses ? BRN_MENU_FOCUS : step.result,
			};
		}
	}
}
