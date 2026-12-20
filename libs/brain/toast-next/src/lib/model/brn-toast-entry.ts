import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnToastCloseFocus, BrnToastEntry, BrnToastLiveState, BrnToastStep } from './brn-toast-model';

export function brnToastWithEntry<Data>(
	state: BrnToastLiveState<Data>,
	id: string,
	change: (entry: BrnToastEntry<Data>) => BrnToastEntry<Data> | null,
): BrnToastStep<Data> {
	const entry = state.toasts.find((toast) => toast.id === id);
	const next = entry === undefined ? null : change(entry);
	if (entry === undefined || next === null) return { state, commands: [] };
	return { state: { ...state, toasts: state.toasts.map((toast) => (toast.id === id ? next : toast)) }, commands: [] };
}

export function brnToastMeasured<Data>(entry: BrnToastEntry<Data>, height: BrnPx): BrnToastEntry<Data> | null {
	return entry.phase === 'ending' || entry.height === height ? null : { ...entry, height };
}

export function brnToastCloseFocused<Data>(
	entry: BrnToastEntry<Data>,
	focus: BrnToastCloseFocus,
): BrnToastEntry<Data> | null {
	return entry.closeFocus === focus ? null : { ...entry, closeFocus: focus };
}
