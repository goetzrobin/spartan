import type { BrnTextDirection } from '@spartan-ng/brain/core';
import type { BrnOrientation } from '@spartan-ng/brain/resizable-next';
import type {
	BrnAccordionContext,
	BrnAccordionEvent,
	BrnAccordionKey,
	BrnAccordionLive,
	BrnAccordionRefs,
	BrnAccordionStep,
} from './brn-accordion-model';

export const BRN_ACCORDION_KEYS: readonly BrnAccordionKey[] = [
	'ArrowDown',
	'ArrowUp',
	'ArrowLeft',
	'ArrowRight',
	'Home',
	'End',
	'PageUp',
	'PageDown',
];
export const BRN_ACCORDION_PAGE_STEP = 10;

const FIRST = 0;

export type BrnAccordionMove = 'next' | 'previous' | 'first' | 'last' | 'page-back' | 'page-forward';

type KeyPressed<R extends BrnAccordionRefs> = Extract<BrnAccordionEvent<R>, { readonly type: 'trigger-key-pressed' }>;

interface Stop<R extends BrnAccordionRefs> {
	readonly item: R['item'];
	readonly trigger: R['trigger'];
	readonly enabled: boolean;
}

export function brnAccordionKeyOf(key: string): BrnAccordionKey | null {
	return BRN_ACCORDION_KEYS.find((known) => known === key) ?? null;
}

export function brnAccordionMoveOf(
	key: BrnAccordionKey,
	orientation: BrnOrientation,
	direction: BrnTextDirection,
): BrnAccordionMove | null {
	const vertical = orientation === 'vertical';
	const leftToRight = direction === 'ltr';
	switch (key) {
		case 'ArrowDown': {
			return vertical ? 'next' : null;
		}
		case 'ArrowUp': {
			return vertical ? 'previous' : null;
		}
		case 'ArrowRight': {
			if (vertical) return null;
			return leftToRight ? 'next' : 'previous';
		}
		case 'ArrowLeft': {
			if (vertical) return null;
			return leftToRight ? 'previous' : 'next';
		}
		case 'Home': {
			return 'first';
		}
		case 'End': {
			return 'last';
		}
		case 'PageUp': {
			return 'page-back';
		}
		case 'PageDown': {
			return 'page-forward';
		}
	}
}

function stopsOf<R extends BrnAccordionRefs>(
	state: BrnAccordionLive<R>,
	context: BrnAccordionContext,
): readonly Stop<R>[] {
	return state.entries.flatMap((entry) =>
		entry.trigger.kind === 'attached'
			? [
					{
						item: entry.item,
						trigger: entry.trigger.trigger,
						enabled: !context.disabled && !entry.disabled && !entry.trigger.disabled,
					},
				]
			: [],
	);
}

function firstEnabled<R extends BrnAccordionRefs>(stops: readonly Stop<R>[]): Stop<R> | null {
	return stops.find((stop) => stop.enabled) ?? null;
}

function lastEnabled<R extends BrnAccordionRefs>(stops: readonly Stop<R>[]): Stop<R> | null {
	return firstEnabled([...stops].reverse());
}

function wrapped<R extends BrnAccordionRefs>(
	stops: readonly Stop<R>[],
	from: number,
	move: 'next' | 'previous',
): Stop<R> | null {
	const [self, ...others] = [...stops.slice(from), ...stops.slice(FIRST, from)];
	if (self === undefined) return null;
	return move === 'next' ? firstEnabled([...others, self]) : firstEnabled([...others.reverse(), self]);
}

function targetOf<R extends BrnAccordionRefs>(
	stops: readonly Stop<R>[],
	from: number,
	move: BrnAccordionMove,
): Stop<R> | null {
	switch (move) {
		case 'next':
		case 'previous': {
			return wrapped(stops, from, move);
		}
		case 'first': {
			return firstEnabled(stops);
		}
		case 'last': {
			return lastEnabled(stops);
		}
		case 'page-back': {
			return firstEnabled(stops.slice(Math.max(from - BRN_ACCORDION_PAGE_STEP, FIRST)));
		}
		case 'page-forward': {
			return lastEnabled(stops.filter((_, index) => index <= from + BRN_ACCORDION_PAGE_STEP));
		}
	}
}

export function brnAccordionKeyPressed<R extends BrnAccordionRefs>(
	state: BrnAccordionLive<R>,
	event: KeyPressed<R>,
	context: BrnAccordionContext,
): BrnAccordionStep<R> {
	if (!context.arrowKeyNavigation || event.modified || event.cancelled) return { state, commands: [] };
	const move = brnAccordionMoveOf(event.key, context.orientation, event.direction);
	const stops = stopsOf(state, context);
	const from = stops.findIndex((stop) => stop.item === event.item && stop.trigger === event.trigger);
	if (move === null || from < FIRST) return { state, commands: [] };
	const target = targetOf(stops, from, move);
	return {
		state,
		commands: [
			{ type: 'prevent-key-default', source: event.source },
			...(target === null ? [] : [{ type: 'focus-trigger', trigger: target.trigger } as const]),
		],
	};
}
