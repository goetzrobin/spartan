import { brnFilterQuery, brnFilterVisibleEntries } from './filter-derived';
import { brnFilterKeyAction, brnFilterKeyMove } from './filter-keys';
import { brnFilterListAfter } from './filter-list-events';
import type {
	BrnFilterCommand,
	BrnFilterContext,
	BrnFilterEvent,
	BrnFilterHighlight,
	BrnFilterKeyResult,
	BrnFilterLive,
	BrnFilterOpen,
	BrnFilterState,
	BrnFilterStep,
	BrnFilterValueChangeReason,
} from './filter-model';
import {
	brnFilterDestroyed,
	brnFilterPopupClosed,
	brnFilterPopupHidden,
	brnFilterPopupOpened,
	brnFilterProposal,
} from './filter-popup';
import {
	BRN_FILTER_NO_KEY_RESULT,
	brnFilterCurrentIndex,
	brnFilterHighlightCommands,
	brnFilterSettled,
	brnFilterUnchanged,
} from './filter-settle';
import type { BrnFilterKeyPress } from './filter-types';
import type { BrnHighlightReason } from './highlight-reason';
import {
	BRN_LIST_NO_HIGHLIGHT as BRN_FILTER_NO_HIGHLIGHT,
	brnListHighlightAt as brnFilterHighlightAt,
	brnListHighlightOf as brnFilterHighlightOf,
	brnListNextIndex as brnFilterNextIndex,
} from './list-highlight';
import type { BrnSequenceMove } from './sequence-move';

type Open<Key> = BrnFilterOpen<Key>;
type OpenStep<Key> = (state: Open<Key>) => BrnFilterStep<Key>;

function whenOpen<Key>(state: BrnFilterLive<Key>, step: OpenStep<Key>): BrnFilterStep<Key> {
	switch (state.kind) {
		case 'open': {
			return step(state);
		}
		case 'closed':
		case 'closing': {
			return brnFilterUnchanged(state);
		}
	}
}

function edited<Key>(value: string): BrnFilterCommand<Key> {
	return brnFilterProposal(value, value === '' ? 'input-clear' : 'input-change');
}

function highlighted<Key>(
	state: Open<Key>,
	highlight: BrnFilterHighlight<Key>,
	result: BrnFilterKeyResult,
	clearedBy: BrnHighlightReason,
): BrnFilterStep<Key> {
	return {
		state: { ...state, highlight, anchor: { kind: 'none' } },
		commands: brnFilterHighlightCommands(state.highlight, highlight, clearedBy),
		result,
	};
}

function moved<Key>(
	state: Open<Key>,
	move: BrnSequenceMove,
	context: BrnFilterContext,
	result: BrnFilterKeyResult,
): BrnFilterStep<Key> {
	const rendered = brnFilterVisibleEntries(state, context.limit);
	const index = brnFilterNextIndex(rendered, brnFilterCurrentIndex(state), move, {
		loopFocus: context.loopFocus,
		allowEscape: context.loopFocus && context.autoHighlight === false,
		skipDisabled: context.skipDisabled,
	});
	return highlighted(state, brnFilterHighlightAt(rendered, index, 'keyboard'), result, 'keyboard');
}

function keyResult(action: BrnFilterKeyResult['action'], preventDefault: boolean, stopPropagation: boolean) {
	return { action, preventDefault, stopPropagation };
}

function keyPressed<Key>(state: Open<Key>, press: BrnFilterKeyPress, context: BrnFilterContext): BrnFilterStep<Key> {
	const typed: Open<Key> = { ...state, modality: 'keyboard' };
	const rtl = context.direction === 'rtl';
	const rendered = brnFilterVisibleEntries(typed, context.limit);
	const active = typed.highlight.kind === 'item' ? rendered[typed.highlight.index] : undefined;
	const action = brnFilterKeyAction(press, {
		orientation: context.orientation,
		rtl,
		hasActiveItem: active !== undefined,
		activeItemOpensSubmenu: active?.opensSubmenu ?? false,
		hasValue: typed.value !== '',
	});
	const plain = (preventDefault: boolean, stopPropagation: boolean): BrnFilterStep<Key> => ({
		state: typed,
		commands: [],
		result: keyResult(action, preventDefault, stopPropagation),
	});
	switch (action) {
		case 'ignore': {
			return plain(false, false);
		}
		case 'edit': {
			return plain(false, true);
		}
		case 'submenu':
		case 'block':
		case 'close': {
			return plain(true, true);
		}
		case 'activate': {
			const commands: readonly BrnFilterCommand<Key>[] =
				active === undefined ? [] : [{ type: 'activate-item', key: active.key }];
			return { state: typed, commands, result: keyResult(action, true, false) };
		}
		case 'enter-list': {
			const index = brnFilterNextIndex(rendered, -1, press.key === 'ArrowDown' ? 'first' : 'last', {
				loopFocus: false,
				allowEscape: false,
				skipDisabled: context.skipDisabled,
			});
			if (index === -1) return plain(false, true);
			return highlighted(
				typed,
				brnFilterHighlightAt(rendered, index, 'keyboard'),
				keyResult(action, true, true),
				'keyboard',
			);
		}
		case 'navigate': {
			const move = brnFilterKeyMove(press.key, context.orientation, rtl);
			if (move === null) return plain(false, false);
			return moved(typed, move, context, keyResult(action, true, move === 'next' || move === 'previous'));
		}
	}
}

function accepted<Key>(state: Open<Key>, reason: BrnFilterValueChangeReason, context: BrnFilterContext) {
	if (context.autoHighlight !== false) return brnFilterUnchanged(state);
	const cleared = highlighted(state, BRN_FILTER_NO_HIGHLIGHT, BRN_FILTER_NO_KEY_RESULT, 'none');
	return reason === 'popup-close' ? { ...cleared, state: { ...cleared.state, anchor: state.anchor } } : cleared;
}

function live<Key>(
	state: BrnFilterLive<Key>,
	event: BrnFilterEvent<Key>,
	context: BrnFilterContext,
): BrnFilterStep<Key> {
	switch (event.type) {
		case 'item-registered':
		case 'item-changed':
		case 'item-removed':
		case 'items-ordered':
		case 'items-input-changed':
		case 'group-registered':
		case 'group-removed':
		case 'matching-input-changed': {
			return brnFilterSettled(state, brnFilterListAfter(state, event), context, 'list', []);
		}
		case 'value-changed': {
			const changed = brnFilterListAfter(state, event);
			const cause =
				brnFilterQuery(changed, context.normalizeQuery) === brnFilterQuery(state, context.normalizeQuery)
					? 'list'
					: 'query';
			return brnFilterSettled(state, changed, context, cause, []);
		}
		case 'change-accepted': {
			return whenOpen(state, (open) => accepted(open, event.reason, context));
		}
		case 'input-edited': {
			return whenOpen(state, (open) =>
				event.composing ? brnFilterUnchanged(open) : { ...brnFilterUnchanged(open), commands: [edited(event.value)] },
			);
		}
		case 'composition-ended': {
			return whenOpen(state, (open) => ({ ...brnFilterUnchanged(open), commands: [edited(event.value)] }));
		}
		case 'key-pressed': {
			return whenOpen(state, (open) => keyPressed(open, event.press, context));
		}
		case 'input-focused': {
			return whenOpen(state, (open) => {
				const focused: Open<Key> = { ...open, inputFocusVisible: true };
				const returned = event.from === 'item' && !event.refocus && context.autoHighlight !== 'always';
				return returned
					? highlighted(focused, BRN_FILTER_NO_HIGHLIGHT, BRN_FILTER_NO_KEY_RESULT, 'none')
					: brnFilterUnchanged(focused);
			});
		}
		case 'input-blurred': {
			return whenOpen(state, (open) => brnFilterUnchanged({ ...open, inputFocusVisible: false }));
		}
		case 'input-pressed':
		case 'list-pointed': {
			return whenOpen(state, (open) => brnFilterUnchanged({ ...open, modality: 'pointer' }));
		}
		case 'input-hovered': {
			return whenOpen(state, (open) => ({
				...brnFilterUnchanged({ ...open, modality: 'pointer' }),
				commands: [{ type: 'focus-input' }],
			}));
		}
		case 'item-hovered': {
			return whenOpen(state, (open) => {
				if (!event.moved) return brnFilterUnchanged(open);
				const pointed: Open<Key> = { ...open, modality: 'pointer' };
				if (!context.highlightItemOnHover) return brnFilterUnchanged(pointed);
				const target = brnFilterHighlightOf(brnFilterVisibleEntries(pointed, context.limit), event.key, 'pointer');
				return target.kind === 'none'
					? brnFilterUnchanged(pointed)
					: highlighted(pointed, target, BRN_FILTER_NO_KEY_RESULT, 'pointer');
			});
		}
		case 'items-left': {
			return whenOpen(state, (open) =>
				event.pointerType !== 'touch' &&
				event.to === 'outside' &&
				open.modality === 'pointer' &&
				context.highlightItemOnHover &&
				!context.keepHighlight
					? highlighted(open, BRN_FILTER_NO_HIGHLIGHT, BRN_FILTER_NO_KEY_RESULT, 'pointer')
					: brnFilterUnchanged(open),
			);
		}
		case 'clear-pressed': {
			return {
				...brnFilterUnchanged(state),
				commands: [brnFilterProposal('', 'clear-press'), { type: 'focus-input' }],
			};
		}
		case 'popup-opened': {
			return brnFilterPopupOpened(state, event, context);
		}
		case 'popup-closed': {
			return brnFilterPopupClosed(state);
		}
		case 'popup-hidden': {
			return brnFilterPopupHidden(state, context);
		}
		case 'highlight-requested': {
			return whenOpen(state, (open) => {
				const rendered = brnFilterVisibleEntries(open, context.limit);
				const target =
					event.key === null ? BRN_FILTER_NO_HIGHLIGHT : brnFilterHighlightOf(rendered, event.key, event.reason);
				return highlighted(open, target, BRN_FILTER_NO_KEY_RESULT, event.reason);
			});
		}
		case 'move-requested': {
			return whenOpen(state, (open) => moved(open, event.move, context, BRN_FILTER_NO_KEY_RESULT));
		}
		case 'destroyed': {
			return brnFilterDestroyed(state);
		}
	}
}

export function nextBrnFilterState<Key>(
	state: BrnFilterState<Key>,
	event: BrnFilterEvent<Key>,
	context: BrnFilterContext,
): BrnFilterStep<Key> {
	switch (state.kind) {
		case 'destroyed': {
			return brnFilterUnchanged(state);
		}
		case 'closed':
		case 'open':
		case 'closing': {
			return live(state, event, context);
		}
	}
}
