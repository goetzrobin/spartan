export type BrnComboboxPartListEvent<Part> =
	| { readonly type: 'part-registered'; readonly part: Part }
	| { readonly type: 'part-unregistered'; readonly part: Part };

export type BrnComboboxPartListOutsideEvent = never;

export interface BrnComboboxPartListStep<Part> {
	readonly state: readonly Part[];
	readonly commands: readonly never[];
	readonly result: null;
}

export function nextBrnComboboxPartList<Part>(
	state: readonly Part[],
	event: BrnComboboxPartListEvent<Part>,
): BrnComboboxPartListStep<Part> {
	const others = state.filter((part) => part !== event.part);
	switch (event.type) {
		case 'part-registered': {
			return { state: [...others, event.part], commands: [], result: null };
		}
		case 'part-unregistered': {
			return { state: others, commands: [], result: null };
		}
	}
}
