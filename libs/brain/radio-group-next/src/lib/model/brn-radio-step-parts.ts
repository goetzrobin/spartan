import type {
	BrnRadioCommand,
	BrnRadioParts,
	BrnRadioResult,
	BrnRadioState,
	BrnRadioStep,
	BrnRadioWait,
	BrnRadioWaitKind,
} from './brn-radio-model';
import { brnRadioDisabled } from './brn-radio-model';

export type Live<Indicator, Presence, Button> = Exclude<
	BrnRadioState<Indicator, Presence, Button>,
	{ readonly kind: 'destroyed' }
>;
export type Step<Indicator, Presence, Button> = BrnRadioStep<Indicator, Presence, Button>;
export type Command<Indicator, Presence, Button> = BrnRadioCommand<Indicator, Presence, Button>;

const IGNORED: BrnRadioResult = { decision: 'ignored' };
const ACCEPTED: BrnRadioResult = { decision: 'accepted' };

export function stay<Indicator, Presence, Button>(
	state: BrnRadioState<Indicator, Presence, Button>,
): Step<Indicator, Presence, Button> {
	return { state, commands: [], result: IGNORED };
}

export function moved<Indicator, Presence, Button>(
	state: BrnRadioState<Indicator, Presence, Button>,
	commands: readonly Command<Indicator, Presence, Button>[] = [],
): Step<Indicator, Presence, Button> {
	return { state, commands, result: ACCEPTED };
}

export function partsOf<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
): BrnRadioParts<Indicator, Presence, Button> {
	return {
		change: state.change,
		disabled: state.disabled,
		itemDisabled: state.itemDisabled,
		indicators: state.indicators,
		presences: state.presences,
		buttons: state.buttons,
	};
}

export function mounts<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
): Command<Indicator, Presence, Button>[] {
	return state.presences
		.filter((entry) => !entry.keepMounted)
		.map(({ presence }) => ({ type: 'mount-indicator', presence }));
}

export function unmounts<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
): Command<Indicator, Presence, Button>[] {
	return state.presences
		.filter((entry) => !entry.keepMounted)
		.map(({ presence }) => ({ type: 'unmount-indicator', presence }));
}

export function shows<Indicator, Presence, Button>(state: Live<Indicator, Presence, Button>): boolean {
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

export function checkedOf<Indicator, Presence, Button>(state: Live<Indicator, Presence, Button>): boolean {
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

export function synced<Indicator, Presence, Button>(
	state: Live<Indicator, Presence, Button>,
): Command<Indicator, Presence, Button>[] {
	const checked = checkedOf(state);
	const disabled = brnRadioDisabled(state);
	return state.buttons.map((button) => ({ type: 'sync-button', button, checked, disabled }));
}

export function initialised<Indicator, Presence, Button>(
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

export function checkedChanged<Indicator, Presence, Button>(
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

export function uncheckedChanged<Indicator, Presence, Button>(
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

export function awaits<Indicator, Presence, Button>(state: Live<Indicator, Presence, Button>): BrnRadioWaitKind | null {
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

export function waitEnded<Indicator, Presence, Button>(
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

export function disabledChanged<Indicator, Presence, Button>(
	disabled: boolean,
): Command<Indicator, Presence, Button>[] {
	return disabled ? [{ type: 'sync-tab-stop' }, { type: 'report-disabled' }] : [{ type: 'sync-tab-stop' }];
}
