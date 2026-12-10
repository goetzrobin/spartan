import type { BrnFieldLive, BrnFieldRegistered } from './brn-field-model';

type Registered<Handle> = BrnFieldRegistered<Handle>;
type Change<Handle> = Partial<Pick<Registered<Handle>, 'name' | 'disabled' | 'invalid'>>;

export function brnFieldEarlierOf<Handle>(state: BrnFieldLive<Handle>, source: string): Registered<Handle> | null {
	return state.earlier.find((entry) => entry.source === source) ?? null;
}

export function brnFieldEarlierChanged<Handle>(
	state: BrnFieldLive<Handle>,
	source: string,
	change: Change<Handle>,
): BrnFieldLive<Handle> {
	return {
		...state,
		earlier: state.earlier.map((entry) => (entry.source === source ? { ...entry, ...change } : entry)),
	};
}

export function brnFieldEarlierWithout<Handle>(
	state: BrnFieldLive<Handle>,
	source: string,
): readonly Registered<Handle>[] {
	return state.earlier.filter((entry) => entry.source !== source);
}
