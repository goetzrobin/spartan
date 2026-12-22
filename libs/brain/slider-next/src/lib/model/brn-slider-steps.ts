import { brnSliderAnswered, brnSliderAsked, brnSliderCancelled } from './brn-slider-ask';
import type {
	BrnSliderCommand,
	BrnSliderContext,
	BrnSliderEvent,
	BrnSliderState,
	BrnSliderStep,
} from './brn-slider-model';
import { brnSliderSameSize } from './brn-slider-model';
import { brnSliderThumbIndex } from './brn-slider-numbers';
import {
	brnSliderDisabled,
	brnSliderMousePressed,
	brnSliderMoved,
	brnSliderPointerSettled,
	brnSliderPressed,
	brnSliderReleased,
} from './brn-slider-pointer';
import { BRN_SLIDER_ACCEPTED, brnSliderIgnored } from './brn-slider-results';
import {
	BRN_SLIDER_NAVIGATION_KEYS,
	BRN_SLIDER_PAGE_KEYS,
	brnSliderKeyValue,
	brnSliderNativeValue,
} from './brn-slider-thumb-values';
import {
	brnSliderPointerCancelled,
	brnSliderTouched,
	brnSliderTouchEnded,
	brnSliderTouchMoved,
} from './brn-slider-touch';

type Live = Extract<BrnSliderState, { readonly kind: 'live' }>;
type KeyPressed<Cause> = Extract<BrnSliderEvent<Cause>, { readonly type: 'thumb-key-pressed' }>;

function keyPressed<Cause>(state: Live, event: KeyPressed<Cause>, context: BrnSliderContext): BrnSliderStep<Cause> {
	const handled = BRN_SLIDER_NAVIGATION_KEYS.includes(event.key) || BRN_SLIDER_PAGE_KEYS.includes(event.key);
	if (event.prevented || !handled || context.disabled) return brnSliderIgnored(state);
	const stop: readonly BrnSliderCommand<Cause>[] = BRN_SLIDER_NAVIGATION_KEYS.includes(event.key)
		? [{ type: 'stop-propagation', cause: event.cause }]
		: [];
	const value = brnSliderKeyValue(state.thumbs, event, context);
	const prevent: BrnSliderCommand<Cause> = { type: 'prevent-default', cause: event.cause };
	const refocus: readonly BrnSliderCommand<Cause>[] = event.focusVisible
		? []
		: [{ type: 'refocus-thumb', index: event.index }];
	if (value === null) return { state, commands: [...stop, ...refocus, prevent], result: BRN_SLIDER_ACCEPTED };
	const proposal = { value, reason: 'keyboard', thumbIndex: event.index, swapped: false } as const;
	const asked = brnSliderAsked(state, proposal, event.cause, context);
	return {
		state: asked.state,
		commands: [...stop, ...refocus, ...asked.commands, prevent],
		result: BRN_SLIDER_ACCEPTED,
	};
}

function emitted<Cause>(
	state: Live,
	event: Extract<BrnSliderEvent<Cause>, { readonly type: 'change-settled' }>,
): BrnSliderStep<Cause> {
	switch (event.reason) {
		case 'input-change':
		case 'keyboard': {
			return {
				state,
				commands: [{ type: 'commit-change', value: event.value, cause: event.cause, reason: event.reason }],
				result: BRN_SLIDER_ACCEPTED,
			};
		}
		case 'track-press':
		case 'drag': {
			return brnSliderPointerSettled(state, event);
		}
	}
}

function failed<Cause>(
	state: Live,
	event: Extract<BrnSliderEvent<Cause>, { readonly type: 'change-settled' }>,
): BrnSliderStep<Cause> {
	switch (event.reason) {
		case 'input-change':
		case 'keyboard': {
			return brnSliderIgnored(state);
		}
		case 'track-press':
		case 'drag': {
			return brnSliderPointerSettled(state, event);
		}
	}
}

function settled<Cause>(
	state: Live,
	event: Extract<BrnSliderEvent<Cause>, { readonly type: 'change-settled' }>,
): BrnSliderStep<Cause> {
	switch (event.outcome) {
		case 'emitted': {
			return emitted(state, event);
		}
		case 'repeated':
		case 'equal':
		case 'refused':
		case 'destroyed': {
			return brnSliderIgnored(state);
		}
		case 'failed': {
			return failed(state, event);
		}
	}
}

function registered<Cause>(
	state: Live,
	{ id, position, disabled }: Extract<BrnSliderEvent<Cause>, { readonly type: 'thumb-registered' }>,
): BrnSliderStep<Cause> {
	if (state.thumbs.some((thumb) => thumb.id === id)) return brnSliderIgnored(state);
	const at = Math.min(Math.max(position, 0), state.thumbs.length);
	const thumbs = [...state.thumbs.slice(0, at), { id, size: null, disabled }, ...state.thumbs.slice(at)];
	return { state: { ...state, thumbs }, commands: [], result: BRN_SLIDER_ACCEPTED };
}

function shifted(index: number | null, removed: number): number | null {
	if (index === null || index < removed) return index;
	return index === removed ? null : index - 1;
}

function unregistered<Cause>(state: Live, id: string): BrnSliderStep<Cause> {
	const removed = state.thumbs.findIndex((thumb) => thumb.id === id);
	if (removed === -1) return brnSliderIgnored(state);
	const gesture =
		state.gesture.kind === 'pressed' && state.gesture.thumbIndex > removed
			? { ...state.gesture, thumbIndex: state.gesture.thumbIndex - 1 }
			: state.gesture;
	return {
		state: {
			...state,
			thumbs: state.thumbs.filter((thumb) => thumb.id !== id),
			active: shifted(state.active, removed),
			lastUsed: shifted(state.lastUsed, removed),
			gesture,
		},
		commands: [],
		result: BRN_SLIDER_ACCEPTED,
	};
}

function thumbDisabled<Cause>(
	state: Live,
	id: string,
	disabled: boolean,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const position = state.thumbs.findIndex((thumb) => thumb.id === id);
	if (position === -1) return brnSliderIgnored(state);
	const lost = disabled && state.active === brnSliderThumbIndex(position, context.values);
	if (!lost && state.thumbs[position]?.disabled === disabled) return brnSliderIgnored(state);
	const thumbs = state.thumbs.map((thumb) => (thumb.id === id ? { ...thumb, disabled } : thumb));
	return {
		state: { ...state, thumbs, active: lost ? null : state.active },
		commands: lost ? [{ type: 'release-focus' }] : [],
		result: BRN_SLIDER_ACCEPTED,
	};
}

function inputChanged<Cause>(
	state: Live,
	event: Extract<BrnSliderEvent<Cause>, { readonly type: 'thumb-input-changed' }>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	const value = brnSliderNativeValue(state.thumbs, event, context);
	if (context.disabled || value === null) return brnSliderIgnored(state);
	const proposal = { value, reason: 'input-change', thumbIndex: event.index, swapped: false } as const;
	const asked = brnSliderAsked(state, proposal, event.cause, context);
	if (asked.commands.length === 0) return brnSliderIgnored(state);
	return { state: asked.state, commands: asked.commands, result: BRN_SLIDER_ACCEPTED };
}

function live<Cause>(state: Live, event: BrnSliderEvent<Cause>, context: BrnSliderContext): BrnSliderStep<Cause> {
	switch (event.type) {
		case 'thumb-registered': {
			return registered(state, event);
		}
		case 'thumb-unregistered': {
			return unregistered(state, event.id);
		}
		case 'label-registered':
		case 'label-unregistered': {
			const labelled = event.type === 'label-registered';
			const labelId = event.type === 'label-registered' ? event.id : null;
			if (state.labelled === labelled && state.labelId === labelId) return brnSliderIgnored(state);
			return { state: { ...state, labelled, labelId }, commands: [], result: BRN_SLIDER_ACCEPTED };
		}
		case 'label-id-changed': {
			if (!state.labelled || state.labelId === event.id) return brnSliderIgnored(state);
			return { state: { ...state, labelId: event.id }, commands: [], result: BRN_SLIDER_ACCEPTED };
		}
		case 'label-clicked': {
			if (state.thumbs.length !== 1) return brnSliderIgnored(state);
			return { state, commands: [{ type: 'focus-thumb', index: 0, visible: true }], result: BRN_SLIDER_ACCEPTED };
		}
		case 'thumb-input-changed': {
			return inputChanged(state, event, context);
		}
		case 'thumb-resized': {
			const known = state.thumbs.some((thumb) => thumb.id === event.id && !brnSliderSameSize(thumb.size, event.size));
			if (!known) return brnSliderIgnored(state);
			const thumbs = state.thumbs.map((thumb) => (thumb.id === event.id ? { ...thumb, size: event.size } : thumb));
			return { state: { ...state, thumbs }, commands: [], result: BRN_SLIDER_ACCEPTED };
		}
		case 'control-resized': {
			if (brnSliderSameSize(state.controlSize, event.size)) return brnSliderIgnored(state);
			return { state: { ...state, controlSize: event.size }, commands: [], result: BRN_SLIDER_ACCEPTED };
		}
		case 'direction-measured': {
			if (state.direction === event.direction) return brnSliderIgnored(state);
			return { state: { ...state, direction: event.direction }, commands: [], result: BRN_SLIDER_ACCEPTED };
		}
		case 'control-pressed': {
			return brnSliderPressed(state, event, context);
		}
		case 'control-mouse-pressed': {
			return brnSliderMousePressed(state, event.cause, event.button);
		}
		case 'pointer-moved': {
			return brnSliderMoved(state, event, context);
		}
		case 'pointer-released': {
			return brnSliderReleased(state, event.cause, event.pointerId, context);
		}
		case 'pointer-cancelled': {
			return brnSliderPointerCancelled(state, event.cause, event.pointerId, context);
		}
		case 'control-touched': {
			return brnSliderTouched(state, event, context);
		}
		case 'touch-moved': {
			return brnSliderTouchMoved(state, event, context);
		}
		case 'touch-ended': {
			return brnSliderTouchEnded(state, event.cause, event.identifier, context);
		}
		case 'thumb-key-pressed': {
			return keyPressed(state, event, context);
		}
		case 'thumb-focused': {
			if (context.disabled || (state.active === event.index && state.lastUsed === event.index)) {
				return brnSliderIgnored(state);
			}
			return {
				state: { ...state, active: event.index, lastUsed: event.index },
				commands: [],
				result: BRN_SLIDER_ACCEPTED,
			};
		}
		case 'thumb-disabled-changed': {
			return thumbDisabled(state, event.id, event.disabled, context);
		}
		case 'disabled-changed': {
			return brnSliderDisabled(state, event.disabled);
		}
		case 'thumb-blurred': {
			if (state.active === null) return brnSliderIgnored(state);
			return { state: { ...state, active: null }, commands: [], result: BRN_SLIDER_ACCEPTED };
		}
		case 'change-cancelled': {
			return brnSliderCancelled(state, event.ask);
		}
		case 'change-answered': {
			return brnSliderAnswered(state, event.ask, event.cause);
		}
		case 'change-settled': {
			return settled(state, event);
		}
		case 'destroyed': {
			return { state: { kind: 'destroyed' }, commands: [], result: BRN_SLIDER_ACCEPTED };
		}
	}
}

export function nextBrnSliderState<Cause>(
	state: BrnSliderState,
	event: BrnSliderEvent<Cause>,
	context: BrnSliderContext,
): BrnSliderStep<Cause> {
	switch (state.kind) {
		case 'destroyed': {
			return brnSliderIgnored(state);
		}
		case 'live': {
			return live(state, event, context);
		}
	}
}
