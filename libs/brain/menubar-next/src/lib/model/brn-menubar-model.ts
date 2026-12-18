export type BrnMenubarState<Entry> = {
	readonly kind: 'live';
	readonly entries: readonly Entry[];
	readonly active: Entry | null;
};

export type BrnMenubarEvent<Entry> =
	| { readonly type: 'trigger-registered'; readonly entry: Entry }
	| { readonly type: 'trigger-removed'; readonly entry: Entry }
	| { readonly type: 'trigger-focused'; readonly entry: Entry }
	| { readonly type: 'trigger-pressed'; readonly entry: Entry };

export type BrnMenubarOutsideEvent = never;

export interface BrnMenubarStep<Entry> {
	readonly state: BrnMenubarState<Entry>;
	readonly commands: readonly never[];
	readonly result: null;
}

export function brnMenubarInitial<Entry>(): BrnMenubarState<Entry> {
	return { kind: 'live', entries: [], active: null };
}

function stepTo<Entry>(state: BrnMenubarState<Entry>): BrnMenubarStep<Entry> {
	return { state, commands: [], result: null };
}

function activate<Entry>(state: BrnMenubarState<Entry>, entry: Entry): BrnMenubarStep<Entry> {
	return stepTo(state.entries.includes(entry) ? { ...state, active: entry } : state);
}

export function nextBrnMenubarState<Entry>(
	state: BrnMenubarState<Entry>,
	event: BrnMenubarEvent<Entry>,
): BrnMenubarStep<Entry> {
	switch (event.type) {
		case 'trigger-registered': {
			if (state.entries.includes(event.entry)) return stepTo(state);
			return stepTo({ ...state, entries: [...state.entries, event.entry] });
		}
		case 'trigger-removed': {
			const entries = state.entries.filter((entry) => entry !== event.entry);
			return stepTo({ ...state, entries, active: state.active === event.entry ? null : state.active });
		}
		case 'trigger-focused':
		case 'trigger-pressed': {
			return activate(state, event.entry);
		}
	}
}
