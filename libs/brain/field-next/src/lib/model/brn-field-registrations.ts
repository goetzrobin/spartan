import type { BrnFieldLive, BrnFieldRegistered, BrnFieldStacked } from './brn-field-model';

type Registered<Handle> = BrnFieldRegistered<Handle>;
type Stacked<Handle> = BrnFieldStacked<Handle>;
type Change<Handle> = Partial<Pick<Registered<Handle>, 'name' | 'disabled' | 'invalid'>>;

export function brnFieldEarlierOf<Handle>(state: BrnFieldLive<Handle>, source: string): Stacked<Handle> | null {
	return state.earlier.find((stacked) => stacked.entry.source === source) ?? null;
}

export function brnFieldEarlierChanged<Handle>(
	state: BrnFieldLive<Handle>,
	source: string,
	change: Change<Handle>,
): BrnFieldLive<Handle> {
	return {
		...state,
		earlier: state.earlier.map((stacked) =>
			stacked.entry.source === source ? { ...stacked, entry: { ...stacked.entry, ...change } } : stacked,
		),
	};
}

export function brnFieldEarlierObserved<Handle>(
	state: BrnFieldLive<Handle>,
	source: string,
	seen: unknown,
	filled: boolean,
): BrnFieldLive<Handle> {
	return {
		...state,
		earlier: state.earlier.map((stacked) => (stacked.entry.source === source ? { ...stacked, seen, filled } : stacked)),
	};
}

export type BrnFieldSourceRole = 'current' | 'earlier' | 'unknown';

export function brnFieldSourceRole<Handle>(state: BrnFieldLive<Handle>, source: string): BrnFieldSourceRole {
	if (state.control.kind === 'registered' && state.control.source === source) return 'current';
	return brnFieldEarlierOf(state, source) === null ? 'unknown' : 'earlier';
}

export function brnFieldEarlierWithout<Handle>(
	state: BrnFieldLive<Handle>,
	source: string,
): readonly Stacked<Handle>[] {
	return state.earlier.filter((stacked) => stacked.entry.source !== source);
}
