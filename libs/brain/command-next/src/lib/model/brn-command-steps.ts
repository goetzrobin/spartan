import type { BrnPointerType } from '@spartan-ng/brain/core';
import { brnCommandGroupTarget, brnCommandKeyAction } from './brn-command-keys';
import {
	brnCommandDisabled,
	type BrnCommandCommand,
	type BrnCommandContext,
	type BrnCommandEntry,
	type BrnCommandEvent,
	type BrnCommandKeyPress,
	type BrnCommandLive,
	type BrnCommandResult,
	type BrnCommandState,
	type BrnCommandStep,
} from './brn-command-model';

const KEEP_DEFAULT: BrnCommandResult = { preventDefault: false };
const PREVENT_DEFAULT: BrnCommandResult = { preventDefault: true };

function unchanged(state: BrnCommandState): BrnCommandStep {
	return { state, commands: [], result: KEEP_DEFAULT };
}

function stepped(state: BrnCommandState, commands: readonly BrnCommandCommand[]): BrnCommandStep {
	return { state, commands, result: KEEP_DEFAULT };
}

function selectable(context: BrnCommandContext): string | null {
	const stop = context.stops.find((candidate) => candidate.key === context.highlighted);
	return stop === undefined || stop.disabled ? null : stop.key;
}

function keyPressed(state: BrnCommandLive, press: BrnCommandKeyPress, context: BrnCommandContext): BrnCommandStep {
	if (brnCommandDisabled(state)) return unchanged(state);
	const action = brnCommandKeyAction(press, context.vimBindings);
	switch (action.kind) {
		case 'ignore':
		case 'edit': {
			return unchanged(state);
		}
		case 'select': {
			const key = selectable(context);
			const commands: readonly BrnCommandCommand[] =
				key === null ? [] : [{ type: 'select-item', key, reason: 'enter-key' }];
			return { state, commands, result: PREVENT_DEFAULT };
		}
		case 'move': {
			return { state, commands: [{ type: 'move-highlight', move: action.move }], result: PREVENT_DEFAULT };
		}
		case 'jump-group': {
			const target = brnCommandGroupTarget(context, action.direction);
			const command: BrnCommandCommand =
				target === null
					? { type: 'move-highlight', move: action.direction === 'down' ? 'next' : 'previous' }
					: { type: 'highlight-item', key: target.key, reason: 'keyboard' };
			return { state, commands: [command], result: PREVENT_DEFAULT };
		}
	}
}

function itemPressed(state: BrnCommandLive, key: string, context: BrnCommandContext): BrnCommandStep {
	const stop = context.stops.find((candidate) => candidate.key === key);
	if (brnCommandDisabled(state) || stop === undefined || stop.disabled) return unchanged(state);
	return stepped(state, [
		{ type: 'highlight-item', key, reason: 'pointer' },
		{ type: 'select-item', key, reason: 'item-press' },
	]);
}

function itemHovered(state: BrnCommandLive, key: string, pointerType: BrnPointerType): BrnCommandStep {
	return brnCommandDisabled(state) ? unchanged(state) : stepped(state, [{ type: 'hover-item', key, pointerType }]);
}

function followBoundValue(
	state: BrnCommandLive,
	entry: BrnCommandEntry | undefined,
	context: BrnCommandContext,
): BrnCommandStep {
	if (state.boundValue === null || entry?.text !== state.boundValue || entry.key === context.highlighted) {
		return unchanged(state);
	}
	return stepped(state, [{ type: 'highlight-item', key: entry.key, reason: 'none' }]);
}

function boundValueChanged(state: BrnCommandLive, value: string | null, context: BrnCommandContext): BrnCommandStep {
	const next: BrnCommandLive = { ...state, boundValue: value };
	return followBoundValue(
		next,
		context.entries.find((entry) => entry.text === value),
		context,
	);
}

function live(state: BrnCommandLive, event: BrnCommandEvent, context: BrnCommandContext): BrnCommandStep {
	switch (event.type) {
		case 'key-pressed': {
			return keyPressed(state, event.press, context);
		}
		case 'item-pressed': {
			return itemPressed(state, event.key, context);
		}
		case 'item-hovered': {
			return itemHovered(state, event.key, event.pointerType);
		}
		case 'item-registered':
		case 'item-changed': {
			return followBoundValue(state, event.entry, context);
		}
		case 'value-input-changed': {
			return boundValueChanged(state, event.value, context);
		}
		case 'search-proposed': {
			const accept: BrnCommandCommand = { type: 'accept-search', value: event.value, reason: event.reason };
			const listener = state.forms.change;
			return stepped(
				state,
				listener === null ? [accept] : [accept, { type: 'notify-form-change', listener, value: event.value }],
			);
		}
		case 'search-input-changed':
		case 'form-value-written': {
			return stepped(state, [{ type: 'apply-search', value: event.value }]);
		}
		case 'disabled-input-changed': {
			return unchanged({ ...state, disabled: { ...state.disabled, input: event.disabled } });
		}
		case 'form-disabled-changed': {
			return unchanged({ ...state, disabled: { ...state.disabled, form: event.disabled } });
		}
		case 'form-change-registered': {
			return unchanged({ ...state, forms: { ...state.forms, change: event.listener } });
		}
		case 'form-touch-registered': {
			return unchanged({ ...state, forms: { ...state.forms, touch: event.listener } });
		}
		case 'input-blurred': {
			const listener = state.forms.touch;
			return stepped(state, listener === null ? [] : [{ type: 'notify-form-touch', listener }]);
		}
		case 'items-rendered': {
			return state.ordering === 'pending'
				? unchanged(state)
				: stepped({ ...state, ordering: 'pending' }, [{ type: 'await-render' }]);
		}
		case 'render-passed': {
			return state.ordering === 'pending'
				? stepped({ ...state, ordering: 'settled' }, [{ type: 'order-items' }])
				: unchanged(state);
		}
		case 'destroyed': {
			return unchanged({ kind: 'destroyed' });
		}
	}
}

export function nextBrnCommandState(
	state: BrnCommandState,
	event: BrnCommandEvent,
	context: BrnCommandContext,
): BrnCommandStep {
	switch (state.kind) {
		case 'live': {
			return live(state, event, context);
		}
		case 'destroyed': {
			return unchanged(state);
		}
	}
}
