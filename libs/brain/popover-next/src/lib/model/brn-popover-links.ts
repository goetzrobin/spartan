export type BrnPopoverLinksState<Handle, Unlink> =
	| { readonly kind: 'apart'; readonly handle: Handle }
	| { readonly kind: 'linked'; readonly handle: Handle; readonly unlinks: readonly Unlink[] };

export type BrnPopoverLinksEvent<Handle, Unlink> =
	| { readonly type: 'linked'; readonly handle: Handle; readonly unlinks: readonly Unlink[] }
	| { readonly type: 'unlinked' };

export type BrnPopoverLinksOutsideEvent = never;

export interface BrnPopoverLinksCommand<Unlink> {
	readonly type: 'unlink';
	readonly unlink: Unlink;
}

export interface BrnPopoverLinksStep<Handle, Unlink> {
	readonly state: BrnPopoverLinksState<Handle, Unlink>;
	readonly commands: readonly BrnPopoverLinksCommand<Unlink>[];
	readonly result: null;
}

function unlinksOf<Handle, Unlink>(state: BrnPopoverLinksState<Handle, Unlink>): readonly Unlink[] {
	switch (state.kind) {
		case 'apart': {
			return [];
		}
		case 'linked': {
			return state.unlinks;
		}
	}
}

export function nextBrnPopoverLinks<Handle, Unlink>(
	state: BrnPopoverLinksState<Handle, Unlink>,
	event: BrnPopoverLinksEvent<Handle, Unlink>,
): BrnPopoverLinksStep<Handle, Unlink> {
	switch (event.type) {
		case 'linked': {
			const unlinks = [...unlinksOf(state), ...event.unlinks];
			return { state: { kind: 'linked', handle: event.handle, unlinks }, commands: [], result: null };
		}
		case 'unlinked': {
			const commands = [...unlinksOf(state)].reverse().map((unlink) => ({ type: 'unlink' as const, unlink }));
			return { state: { kind: 'apart', handle: state.handle }, commands, result: null };
		}
	}
}
