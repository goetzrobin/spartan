import type { BrnTimeOutcome } from '@spartan-ng/brain/core';
import type { BrnRadioEvent, BrnRadioState, BrnRadioWait } from './brn-radio-model';
import { brnRadioDisabled } from './brn-radio-model';
import {
	type Live,
	type Step,
	checkedChanged,
	checkedOf,
	disabledChanged,
	initialised,
	moved,
	shows,
	stay,
	synced,
	uncheckedChanged,
	waitEnded,
} from './brn-radio-step-parts';

function displayChanged<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
	checked: boolean,
	disabled: boolean,
): Step<Indicator, Presence, Button> {
	if (state.kind === 'configuring') return initialised(state, checked, disabled);
	const shown = checked ? checkedChanged(state) : uncheckedChanged(state);
	const after = shown.state;
	if (after.kind === 'destroyed') return shown;
	const next: Live<Indicator, Presence, Button> = after.disabled === disabled ? after : { ...after, disabled };
	if (next === state) return stay(state);
	const [was, now] = [brnRadioDisabled(state), brnRadioDisabled(next)];
	const moves = checkedOf(next) !== checkedOf(state) || was !== now;
	return moved(next, [
		...shown.commands,
		...(moves ? synced(next) : []),
		...(was === now ? [] : disabledChanged<Indicator, Presence, Button>(now)),
	]);
}

function itemDisabledChanged<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
	itemDisabled: boolean,
): Step<Indicator, Presence, Button> {
	if (state.itemDisabled === itemDisabled) return stay(state);
	const next: Live<Indicator, Presence, Button> = { ...state, itemDisabled };
	const [was, now] = [brnRadioDisabled(state), brnRadioDisabled(next)];
	if (state.kind === 'configuring' || was === now) return moved(next);
	return moved(next, [...synced(next), ...disabledChanged<Indicator, Presence, Button>(now)]);
}

function keepMountedChanged<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
	presence: Presence,
	keepMounted: boolean,
): Step<Indicator, Presence, Button> {
	const known = state.presences.find((entry) => entry.presence === presence);
	if (known === undefined || known.keepMounted === keepMounted) return stay(state);
	const presences = state.presences.map((entry) => (entry === known ? { presence, keepMounted } : entry));
	if (shows(state)) return moved({ ...state, presences });
	return moved({ ...state, presences }, [{ type: keepMounted ? 'mount-indicator' : 'unmount-indicator', presence }]);
}

function live<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
	event: BrnRadioEvent<Indicator, Presence, Button>,
): Step<Indicator, Presence, Button> {
	switch (event.type) {
		case 'initialised': {
			return initialised(state, event.checked, event.disabled);
		}
		case 'display-changed': {
			return displayChanged(state, event.checked, event.disabled);
		}
		case 'button-attached': {
			if (state.buttons.includes(event.button)) return stay(state);
			return moved(
				{ ...state, buttons: [...state.buttons, event.button] },
				state.kind === 'configuring'
					? []
					: [
							{
								type: 'sync-button',
								button: event.button,
								checked: checkedOf(state),
								disabled: brnRadioDisabled(state),
							},
						],
			);
		}
		case 'button-detached': {
			if (!state.buttons.includes(event.button)) return stay(state);
			return moved({ ...state, buttons: state.buttons.filter((button) => button !== event.button) });
		}
		case 'indicator-attached': {
			if (state.indicators.includes(event.indicator)) return stay(state);
			return moved({ ...state, indicators: [...state.indicators, event.indicator] });
		}
		case 'indicator-detached': {
			if (!state.indicators.includes(event.indicator)) return stay(state);
			return moved({ ...state, indicators: state.indicators.filter((indicator) => indicator !== event.indicator) });
		}
		case 'presence-attached': {
			if (state.presences.some((entry) => entry.presence === event.presence)) return stay(state);
			const { presence, keepMounted } = event;
			return moved(
				{ ...state, presences: [...state.presences, { presence, keepMounted }] },
				shows(state) || keepMounted ? [{ type: 'mount-indicator', presence }] : [],
			);
		}
		case 'keep-mounted-input-changed': {
			return keepMountedChanged(state, event.presence, event.keepMounted);
		}
		case 'presence-detached': {
			if (!state.presences.some((entry) => entry.presence === event.presence)) return stay(state);
			return moved({ ...state, presences: state.presences.filter((entry) => entry.presence !== event.presence) });
		}
		case 'wait-ended': {
			return waitEnded(state, event.wait);
		}
		case 'item-disabled-changed': {
			return itemDisabledChanged(state, event.disabled);
		}
		case 'id-changed': {
			if (state.buttons.length === 0) return stay(state);
			return moved(
				state,
				state.buttons.map((button) => ({ type: 'announce-button-id' as const, button })),
			);
		}
		case 'destroyed': {
			return moved({ kind: 'destroyed' });
		}
	}
}

export function nextBrnRadioState<Indicator, Presence, Button>(
	state: BrnRadioState<Indicator, Presence, Button>,
	event: BrnRadioEvent<Indicator, Presence, Button>,
): Step<Indicator, Presence, Button> {
	switch (state.kind) {
		case 'destroyed': {
			return stay(state);
		}
		case 'configuring':
		case 'unchecked':
		case 'entering':
		case 'checked':
		case 'leaving': {
			return live(state, event);
		}
	}
}

export function brnRadioWaitEnded<Indicator, Presence, Button>(
	wait: BrnRadioWait,
	outcome: BrnTimeOutcome,
): BrnRadioEvent<Indicator, Presence, Button> {
	switch (outcome) {
		case 'completed':
		case 'interrupted':
		case 'refused': {
			return { type: 'wait-ended', wait };
		}
	}
}
