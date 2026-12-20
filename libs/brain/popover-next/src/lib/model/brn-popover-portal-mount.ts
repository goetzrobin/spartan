export interface BrnPortalPlace<Container, Root> {
	readonly container: Container;
	readonly root: Root;
}

export interface BrnPortalRequest<Container, Root> {
	readonly requested: (BrnPortalPlace<Container, Root> & { readonly connected: boolean }) | null;
	readonly fallback: BrnPortalPlace<Container, Root>;
}

export type BrnPortalMountState<Container, Root, View, Positioner, Owner> =
	| { readonly kind: 'unmounted' }
	| { readonly kind: 'server' }
	| { readonly kind: 'mounting'; readonly place: BrnPortalPlace<Container, Root> }
	| {
			readonly kind: 'placed';
			readonly place: BrnPortalPlace<Container, Root>;
			readonly keptFrom: Container | null;
			readonly view: View;
	  }
	| {
			readonly kind: 'positioned';
			readonly place: BrnPortalPlace<Container, Root>;
			readonly keptFrom: Container | null;
			readonly view: View;
			readonly positioner: Positioner;
			readonly owner: Owner | null;
	  };

export type BrnPortalMountEvent<Container, Root, View, Positioner, Owner> =
	| ({ readonly type: 'mount-started' } & BrnPortalRequest<Container, Root>)
	| { readonly type: 'view-placed'; readonly view: View }
	| {
			readonly type: 'view-positioned';
			readonly view: View;
			readonly positioner: Positioner;
			readonly owner: Owner | null;
	  }
	| { readonly type: 'embed-failed' }
	| ({ readonly type: 'container-changed' } & BrnPortalRequest<Container, Root>)
	| { readonly type: 'unmount-requested' };

export type BrnPortalMountOutsideEvent = never;

export type BrnPortalMountCommand<Container, View, Positioner, Owner> =
	| { readonly type: 'destroy-placed'; readonly view: View }
	| {
			readonly type: 'destroy-positioned';
			readonly view: View;
			readonly positioner: Positioner;
			readonly owner: Owner | null;
	  }
	| { readonly type: 'move-placed'; readonly view: View; readonly to: Container }
	| { readonly type: 'move-positioned'; readonly positioner: Positioner; readonly to: Container }
	| { readonly type: 'report-other-root'; readonly kept: Container };

export type BrnPortalMountResult = 'started' | 'ignored';

export interface BrnPortalMountStep<Container, Root, View, Positioner, Owner> {
	readonly state: BrnPortalMountState<Container, Root, View, Positioner, Owner>;
	readonly commands: readonly BrnPortalMountCommand<Container, View, Positioner, Owner>[];
	readonly result: BrnPortalMountResult;
}

type State<C, R, V, P, O> = BrnPortalMountState<C, R, V, P, O>;
type Step<C, R, V, P, O> = BrnPortalMountStep<C, R, V, P, O>;
type Command<C, V, P, O> = BrnPortalMountCommand<C, V, P, O>;
type Mounted<C, R, V, P, O> = Extract<State<C, R, V, P, O>, { kind: 'placed' | 'positioned' }>;

function ignored<C, R, V, P, O>(
	state: State<C, R, V, P, O>,
	commands: readonly Command<C, V, P, O>[] = [],
): Step<C, R, V, P, O> {
	return { state, commands, result: 'ignored' };
}

export function brnPortalResolved<C, R>(request: BrnPortalRequest<C, R>): BrnPortalPlace<C, R> {
	const requested = request.requested;
	return requested !== null && requested.connected
		? { container: requested.container, root: requested.root }
		: request.fallback;
}

function moved<C, R, V, P, O>(state: Mounted<C, R, V, P, O>, place: BrnPortalPlace<C, R>): Step<C, R, V, P, O> {
	switch (state.kind) {
		case 'placed': {
			return ignored({ ...state, place, keptFrom: null }, [
				{ type: 'move-placed', view: state.view, to: place.container },
			]);
		}
		case 'positioned': {
			const move: Command<C, V, P, O> = { type: 'move-positioned', positioner: state.positioner, to: place.container };
			return ignored({ ...state, place, keptFrom: null }, [move]);
		}
	}
}

function containerChanged<C, R, V, P, O>(
	state: Mounted<C, R, V, P, O>,
	request: BrnPortalRequest<C, R>,
): Step<C, R, V, P, O> {
	const place = brnPortalResolved(request);
	if (place.container === state.place.container) return ignored({ ...state, keptFrom: null });
	if (place.root !== state.place.root) {
		return ignored({ ...state, keptFrom: place.container }, [{ type: 'report-other-root', kept: place.container }]);
	}
	return moved(state, place);
}

function changedWhile<C, R, V, P, O>(
	state: State<C, R, V, P, O>,
	request: BrnPortalRequest<C, R>,
): Step<C, R, V, P, O> {
	switch (state.kind) {
		case 'unmounted':
		case 'server':
		case 'mounting': {
			return ignored(state);
		}
		case 'placed':
		case 'positioned': {
			return containerChanged(state, request);
		}
	}
}

function unmounted<C, R, V, P, O>(state: State<C, R, V, P, O>): Step<C, R, V, P, O> {
	switch (state.kind) {
		case 'server': {
			return ignored(state);
		}
		case 'unmounted':
		case 'mounting': {
			return ignored({ kind: 'unmounted' });
		}
		case 'placed': {
			return ignored({ kind: 'unmounted' }, [{ type: 'destroy-placed', view: state.view }]);
		}
		case 'positioned': {
			const { view, positioner, owner } = state;
			return ignored({ kind: 'unmounted' }, [{ type: 'destroy-positioned', view, positioner, owner }]);
		}
	}
}

export function nextBrnPortalMount<C, R, V, P, O>(
	state: State<C, R, V, P, O>,
	event: BrnPortalMountEvent<C, R, V, P, O>,
): Step<C, R, V, P, O> {
	switch (event.type) {
		case 'mount-started': {
			if (state.kind !== 'unmounted') return ignored(state);
			return { state: { kind: 'mounting', place: brnPortalResolved(event) }, commands: [], result: 'started' };
		}
		case 'view-placed': {
			if (state.kind !== 'mounting') return ignored(state);
			return ignored({ kind: 'placed', place: state.place, keptFrom: null, view: event.view });
		}
		case 'view-positioned': {
			if (state.kind !== 'mounting') return ignored(state);
			const { view, positioner, owner } = event;
			return ignored({ kind: 'positioned', place: state.place, keptFrom: null, view, positioner, owner });
		}
		case 'embed-failed': {
			return state.kind === 'mounting' ? ignored({ kind: 'unmounted' }) : ignored(state);
		}
		case 'container-changed': {
			return changedWhile(state, event);
		}
		case 'unmount-requested': {
			return unmounted(state);
		}
	}
}

export function brnPortalMountContainer<C, R, V, P, O>(state: State<C, R, V, P, O>): C | null {
	switch (state.kind) {
		case 'unmounted':
		case 'server': {
			return null;
		}
		case 'mounting':
		case 'placed':
		case 'positioned': {
			return state.place.container;
		}
	}
}
