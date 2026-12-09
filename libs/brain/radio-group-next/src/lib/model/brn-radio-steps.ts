import type { BrnTimeOutcome } from '@spartan-ng/brain/core';
import type {
	BrnRadioCommand,
	BrnRadioEvent,
	BrnRadioParts,
	BrnRadioResult,
	BrnRadioState,
	BrnRadioStep,
	BrnRadioWait,
	BrnRadioWaitKind,
} from './brn-radio-model';

type Live<Indicator, Presence, Button> = Exclude<
	BrnRadioState<Indicator, Presence, Button>,
	{ readonly kind: 'destroyed' }
>;
type Step<Indicator, Presence, Button> = BrnRadioStep<Indicator, Presence, Button>;
type Command<Indicator, Presence, Button> = BrnRadioCommand<Indicator, Presence, Button>;

const IGNORED: BrnRadioResult = { decision: 'ignored' };
const ACCEPTED: BrnRadioResult = { decision: 'accepted' };

function stay<Indicator, Presence, Button>(
	state: BrnRadioState<Indicator, Presence, Button>,
): Step<Indicator, Presence, Button> {
	return { state, commands: [], result: IGNORED };
}

function moved<Indicator, Presence, Button>(
	state: BrnRadioState<Indicator, Presence, Button>,
	commands: readonly Command<Indicator, Presence, Button>[] = [],
): Step<Indicator, Presence, Button> {
	return { state, commands, result: ACCEPTED };
}

function partsOf<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
): BrnRadioParts<Indicator, Presence, Button> {
	return {
		change: state.change,
		disabled: state.disabled,
		indicators: state.indicators,
		presences: state.presences,
		buttons: state.buttons,
	};
}

function mounts<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
): Command<Indicator, Presence, Button>[] {
	return state.presences.map((presence) => ({ type: 'mount-indicator', presence }));
}

function unmounts<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
): Command<Indicator, Presence, Button>[] {
	return state.presences.map((presence) => ({ type: 'unmount-indicator', presence }));
}

function shows<Indicator, Presence, Button>(state: Live<Indicator, Presence, Button>): boolean {
	switch (state.kind) {
		case 'configuring':
		case 'unchecked': {
			return false;
		}
		case 'entering':
		case 'checked':
		case 'leaving': {
			return true;
		}
	}
}

function checkedOf<Indicator, Presence, Button>(state: Live<Indicator, Presence, Button>): boolean {
	switch (state.kind) {
		case 'configuring':
		case 'unchecked':
		case 'leaving': {
			return false;
		}
		case 'entering':
		case 'checked': {
			return true;
		}
	}
}

function synced<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
): Command<Indicator, Presence, Button>[] {
	const checked = checkedOf(state);
	return state.buttons.map((button) => ({ type: 'sync-button', button, checked, disabled: state.disabled }));
}

function initialised<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
	checked: boolean,
	disabled: boolean,
): Step<Indicator, Presence, Button> {
	switch (state.kind) {
		case 'configuring': {
			const next: Live<Indicator, Presence, Button> = {
				...partsOf(state),
				disabled,
				kind: checked ? 'checked' : 'unchecked',
			};
			return moved(next, [...(checked ? mounts(state) : []), ...synced(next)]);
		}
		case 'unchecked':
		case 'entering':
		case 'checked':
		case 'leaving': {
			return stay(state);
		}
	}
}

function checkedChanged<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
): Step<Indicator, Presence, Button> {
	const change = state.change + 1;
	const parts = { ...partsOf(state), change };
	switch (state.kind) {
		case 'unchecked': {
			return moved({ ...parts, kind: 'entering' }, [
				...mounts(state),
				{ type: 'await-frame', wait: { kind: 'frame', change } },
			]);
		}
		case 'leaving': {
			return moved({ ...parts, kind: 'checked' });
		}
		case 'configuring':
		case 'entering':
		case 'checked': {
			return stay(state);
		}
	}
}

function uncheckedChanged<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
): Step<Indicator, Presence, Button> {
	const change = state.change + 1;
	switch (state.kind) {
		case 'entering':
		case 'checked': {
			return moved({ ...partsOf(state), change, kind: 'leaving' }, [
				{ type: 'await-animations', wait: { kind: 'animations', change }, indicator: state.indicators[0] ?? null },
			]);
		}
		case 'configuring':
		case 'unchecked':
		case 'leaving': {
			return stay(state);
		}
	}
}

function awaits<Indicator, Presence, Button>(state: Live<Indicator, Presence, Button>): BrnRadioWaitKind | null {
	switch (state.kind) {
		case 'entering': {
			return 'frame';
		}
		case 'leaving': {
			return 'animations';
		}
		case 'configuring':
		case 'unchecked':
		case 'checked': {
			return null;
		}
	}
}

function waitEnded<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
	wait: BrnRadioWait,
): Step<Indicator, Presence, Button> {
	if (wait.change !== state.change) return stay(state);
	if (awaits(state) !== wait.kind) return stay(state);
	switch (wait.kind) {
		case 'frame': {
			return moved({ ...partsOf(state), kind: 'checked' });
		}
		case 'animations': {
			return moved({ ...partsOf(state), kind: 'unchecked' }, unmounts(state));
		}
	}
}

function disabledChanged<Indicator, Presence, Button>(disabled: boolean): Command<Indicator, Presence, Button>[] {
	return disabled ? [{ type: 'sync-tab-stop' }, { type: 'report-disabled' }] : [{ type: 'sync-tab-stop' }];
}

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
	const moves = checkedOf(next) !== checkedOf(state) || next.disabled !== state.disabled;
	return moved(next, [
		...shown.commands,
		...(moves ? synced(next) : []),
		...(next.disabled === state.disabled ? [] : disabledChanged<Indicator, Presence, Button>(disabled)),
	]);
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
					: [{ type: 'sync-button', button: event.button, checked: checkedOf(state), disabled: state.disabled }],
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
			if (state.presences.includes(event.presence)) return stay(state);
			return moved(
				{ ...state, presences: [...state.presences, event.presence] },
				shows(state) ? [{ type: 'mount-indicator', presence: event.presence }] : [],
			);
		}
		case 'presence-detached': {
			if (!state.presences.includes(event.presence)) return stay(state);
			return moved({ ...state, presences: state.presences.filter((presence) => presence !== event.presence) });
		}
		case 'wait-ended': {
			return waitEnded(state, event.wait);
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
