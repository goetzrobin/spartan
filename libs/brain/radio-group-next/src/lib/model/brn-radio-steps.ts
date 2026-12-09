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

type Live<Indicator, Presence> = Exclude<BrnRadioState<Indicator, Presence>, { readonly kind: 'destroyed' }>;
type Step<Indicator, Presence> = BrnRadioStep<Indicator, Presence>;
type Command<Indicator, Presence> = BrnRadioCommand<Indicator, Presence>;

const IGNORED: BrnRadioResult = { decision: 'ignored' };
const ACCEPTED: BrnRadioResult = { decision: 'accepted' };

function stay<Indicator, Presence>(state: BrnRadioState<Indicator, Presence>): Step<Indicator, Presence> {
	return { state, commands: [], result: IGNORED };
}

function moved<Indicator, Presence>(
	state: BrnRadioState<Indicator, Presence>,
	commands: readonly Command<Indicator, Presence>[] = [],
): Step<Indicator, Presence> {
	return { state, commands, result: ACCEPTED };
}

function partsOf<Indicator, Presence>(state: Live<Indicator, Presence>): BrnRadioParts<Indicator, Presence> {
	return { change: state.change, indicators: state.indicators, presences: state.presences };
}

function mounts<Indicator, Presence>(state: Live<Indicator, Presence>): Command<Indicator, Presence>[] {
	return state.presences.map((presence) => ({ type: 'mount-indicator', presence }));
}

function unmounts<Indicator, Presence>(state: Live<Indicator, Presence>): Command<Indicator, Presence>[] {
	return state.presences.map((presence) => ({ type: 'unmount-indicator', presence }));
}

function shows<Indicator, Presence>(state: Live<Indicator, Presence>): boolean {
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

function initialised<Indicator, Presence>(
	state: Live<Indicator, Presence>,
	checked: boolean,
): Step<Indicator, Presence> {
	switch (state.kind) {
		case 'configuring': {
			return checked
				? moved({ ...partsOf(state), kind: 'checked' }, mounts(state))
				: moved({ ...partsOf(state), kind: 'unchecked' });
		}
		case 'unchecked':
		case 'entering':
		case 'checked':
		case 'leaving': {
			return stay(state);
		}
	}
}

function checkedChanged<Indicator, Presence>(state: Live<Indicator, Presence>): Step<Indicator, Presence> {
	const change = state.change + 1;
	const parts = { ...partsOf(state), change };
	switch (state.kind) {
		case 'configuring': {
			return moved({ ...partsOf(state), kind: 'checked' }, mounts(state));
		}
		case 'unchecked': {
			return moved({ ...parts, kind: 'entering' }, [
				...mounts(state),
				{ type: 'await-frame', wait: { kind: 'frame', change } },
			]);
		}
		case 'leaving': {
			return moved({ ...parts, kind: 'checked' });
		}
		case 'entering':
		case 'checked': {
			return stay(state);
		}
	}
}

function uncheckedChanged<Indicator, Presence>(state: Live<Indicator, Presence>): Step<Indicator, Presence> {
	const change = state.change + 1;
	switch (state.kind) {
		case 'configuring': {
			return moved({ ...partsOf(state), kind: 'unchecked' });
		}
		case 'entering':
		case 'checked': {
			return moved({ ...partsOf(state), change, kind: 'leaving' }, [
				{ type: 'await-animations', wait: { kind: 'animations', change }, indicator: state.indicators[0] ?? null },
			]);
		}
		case 'unchecked':
		case 'leaving': {
			return stay(state);
		}
	}
}

function awaits<Indicator, Presence>(state: Live<Indicator, Presence>): BrnRadioWaitKind | null {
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

function waitEnded<Indicator, Presence>(
	state: Live<Indicator, Presence>,
	wait: BrnRadioWait,
): Step<Indicator, Presence> {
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

function live<Indicator, Presence>(
	state: Live<Indicator, Presence>,
	event: BrnRadioEvent<Indicator, Presence>,
): Step<Indicator, Presence> {
	switch (event.type) {
		case 'checked-initialised': {
			return initialised(state, event.checked);
		}
		case 'checked-input-changed': {
			return event.checked ? checkedChanged(state) : uncheckedChanged(state);
		}
		case 'disabled-input-changed': {
			return moved(state, [{ type: 'sync-tab-stop' }]);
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

export function nextBrnRadioState<Indicator, Presence>(
	state: BrnRadioState<Indicator, Presence>,
	event: BrnRadioEvent<Indicator, Presence>,
): Step<Indicator, Presence> {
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
