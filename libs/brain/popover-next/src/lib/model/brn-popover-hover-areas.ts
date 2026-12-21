export type BrnHoverAreasState<Area> =
	{ readonly kind: 'none' } | { readonly kind: 'areas'; readonly areas: readonly [Area, ...Area[]] };

export type BrnHoverAreasEvent<Area> =
	{ readonly type: 'area-added'; readonly element: Area } | { readonly type: 'area-removed'; readonly element: Area };

export type BrnHoverAreasOutsideEvent = never;

export interface BrnHoverAreasStep<Area> {
	readonly state: BrnHoverAreasState<Area>;
	readonly commands: readonly never[];
	readonly result: null;
}

export function brnRegisteredAreas<Area>(state: BrnHoverAreasState<Area>): readonly Area[] {
	switch (state.kind) {
		case 'none': {
			return [];
		}
		case 'areas': {
			return state.areas;
		}
	}
}

function stateOf<Area>(areas: readonly Area[]): BrnHoverAreasState<Area> {
	const [first, ...rest] = areas;
	return first === undefined ? { kind: 'none' } : { kind: 'areas', areas: [first, ...rest] };
}

export function nextBrnHoverAreas<Area>(
	state: BrnHoverAreasState<Area>,
	event: BrnHoverAreasEvent<Area>,
): BrnHoverAreasStep<Area> {
	const areas = brnRegisteredAreas(state);
	switch (event.type) {
		case 'area-added': {
			return { state: stateOf([...areas, event.element]), commands: [], result: null };
		}
		case 'area-removed': {
			return { state: stateOf(areas.filter((area) => area !== event.element)), commands: [], result: null };
		}
	}
}

export function brnLatestHoverArea<Area>(state: BrnHoverAreasState<Area>): Area | null {
	switch (state.kind) {
		case 'none': {
			return null;
		}
		case 'areas': {
			return state.areas.at(-1) ?? null;
		}
	}
}
