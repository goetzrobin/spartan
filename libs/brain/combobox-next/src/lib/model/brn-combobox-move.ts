import {
	brnListHighlightAt,
	brnListHighlightIndex,
	brnListNextIndex,
	brnListPageIndex,
} from '@spartan-ng/brain/core/pure';
import { brnComboboxSettled } from './brn-combobox-list';
import {
	BRN_COMBOBOX_HANDLED,
	type BrnComboboxContext,
	type BrnComboboxKey,
	type BrnComboboxOpen,
	type BrnComboboxStep,
} from './brn-combobox-model';
import { brnComboboxRenderedOf } from './brn-combobox-query';

export type BrnComboboxJump = Extract<BrnComboboxKey, 'home' | 'end' | 'page-up' | 'page-down'>;

const PAGE = 10;

function movedTo<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	index: number,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const highlight = brnListHighlightAt(brnComboboxRenderedOf(state, context), index, 'keyboard');
	const step = brnComboboxSettled<Key, Value, Cause>(state, { ...state, highlight, modality: 'keyboard' }, context, {
		cause: 'list',
		opening: 'none',
		clearedBy: 'keyboard',
	});
	return { ...step, result: BRN_COMBOBOX_HANDLED };
}

export function brnComboboxArrowMoved<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	key: 'arrow-down' | 'arrow-up',
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const index = brnListNextIndex(
		brnComboboxRenderedOf(state, context),
		brnListHighlightIndex(state.highlight),
		key === 'arrow-down' ? 'next' : 'previous',
		{
			loopFocus: context.loopFocus,
			allowEscape: context.loopFocus && context.autoHighlight === 'off',
			skipDisabled: context.skipDisabledItems,
		},
	);
	return movedTo(state, index, context);
}

export function brnComboboxJumpOf(key: BrnComboboxKey): BrnComboboxJump | null {
	switch (key) {
		case 'home':
		case 'end':
		case 'page-up':
		case 'page-down': {
			return key;
		}
		case 'arrow-down':
		case 'arrow-up':
		case 'enter':
		case 'space':
		case 'escape':
		case 'backspace':
		case 'other': {
			return null;
		}
	}
}

export function brnComboboxJumped<Key, Value, Cause>(
	state: BrnComboboxOpen<Key, Value, Cause>,
	jump: BrnComboboxJump,
	context: BrnComboboxContext<Key, Value>,
): BrnComboboxStep<Key, Value, Cause> {
	const rendered = brnComboboxRenderedOf(state, context);
	const current = brnListHighlightIndex(state.highlight);
	const by = (distance: number): number => brnListPageIndex(rendered, current, distance, context.skipDisabledItems);
	switch (jump) {
		case 'home': {
			return movedTo(state, by(-rendered.length), context);
		}
		case 'end': {
			return movedTo(state, by(rendered.length), context);
		}
		case 'page-up': {
			return movedTo(state, by(-PAGE), context);
		}
		case 'page-down': {
			return movedTo(state, by(PAGE), context);
		}
	}
}
