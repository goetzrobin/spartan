export type BrnPortalMountState<Container, View, Positioner, Owner> =
	| { readonly kind: 'unmounted' }
	| { readonly kind: 'server' }
	| { readonly kind: 'mounting'; readonly container: Container }
	| { readonly kind: 'placed'; readonly container: Container; readonly view: View }
	| {
			readonly kind: 'positioned';
			readonly container: Container;
			readonly view: View;
			readonly positioner: Positioner;
			readonly owner: Owner | null;
	  };

export type BrnPortalMountEvent<Container, View, Positioner, Owner> =
	| { readonly type: 'mount-started'; readonly container: Container }
	| { readonly type: 'view-placed'; readonly view: View }
	| {
			readonly type: 'view-positioned';
			readonly view: View;
			readonly positioner: Positioner;
			readonly owner: Owner | null;
	  }
	| { readonly type: 'embed-failed' }
	| { readonly type: 'unmount-requested' };

export type BrnPortalMountOutsideEvent = never;

export type BrnPortalMountCommand<View, Positioner, Owner> =
	| { readonly type: 'destroy-placed'; readonly view: View }
	| {
			readonly type: 'destroy-positioned';
			readonly view: View;
			readonly positioner: Positioner;
			readonly owner: Owner | null;
	  };

export type BrnPortalMountResult = 'started' | 'ignored';

export interface BrnPortalMountStep<Container, View, Positioner, Owner> {
	readonly state: BrnPortalMountState<Container, View, Positioner, Owner>;
	readonly commands: readonly BrnPortalMountCommand<View, Positioner, Owner>[];
	readonly result: BrnPortalMountResult;
}

type State<C, V, P, O> = BrnPortalMountState<C, V, P, O>;
type Step<C, V, P, O> = BrnPortalMountStep<C, V, P, O>;

function ignored<C, V, P, O>(state: State<C, V, P, O>): Step<C, V, P, O> {
	return { state, commands: [], result: 'ignored' };
}

function unmounted<C, V, P, O>(state: State<C, V, P, O>): Step<C, V, P, O> {
	switch (state.kind) {
		case 'server': {
			return ignored(state);
		}
		case 'unmounted':
		case 'mounting': {
			return { state: { kind: 'unmounted' }, commands: [], result: 'ignored' };
		}
		case 'placed': {
			return {
				state: { kind: 'unmounted' },
				commands: [{ type: 'destroy-placed', view: state.view }],
				result: 'ignored',
			};
		}
		case 'positioned': {
			const { view, positioner, owner } = state;
			return {
				state: { kind: 'unmounted' },
				commands: [{ type: 'destroy-positioned', view, positioner, owner }],
				result: 'ignored',
			};
		}
	}
}

export function nextBrnPortalMount<C, V, P, O>(
	state: State<C, V, P, O>,
	event: BrnPortalMountEvent<C, V, P, O>,
): Step<C, V, P, O> {
	switch (event.type) {
		case 'mount-started': {
			if (state.kind !== 'unmounted') return ignored(state);
			return { state: { kind: 'mounting', container: event.container }, commands: [], result: 'started' };
		}
		case 'view-placed': {
			if (state.kind !== 'mounting') return ignored(state);
			return ignored({ kind: 'placed', container: state.container, view: event.view });
		}
		case 'view-positioned': {
			if (state.kind !== 'mounting') return ignored(state);
			const { view, positioner, owner } = event;
			return ignored({ kind: 'positioned', container: state.container, view, positioner, owner });
		}
		case 'embed-failed': {
			return state.kind === 'mounting' ? ignored({ kind: 'unmounted' }) : ignored(state);
		}
		case 'unmount-requested': {
			return unmounted(state);
		}
	}
}

export function brnPortalMountContainer<C, V, P, O>(state: State<C, V, P, O>): C | null {
	switch (state.kind) {
		case 'unmounted':
		case 'server': {
			return null;
		}
		case 'mounting':
		case 'placed':
		case 'positioned': {
			return state.container;
		}
	}
}
