export interface BrnPortalPlace<Container, Root> {
	readonly container: Container;
	readonly root: Root;
}

export type BrnPortalRequested<Container, Root> =
	| { readonly kind: 'inherit' }
	| { readonly kind: 'body' }
	| ({ readonly kind: 'element'; readonly connected: boolean } & BrnPortalPlace<Container, Root>);

export interface BrnPortalRequest<Container, Root> {
	readonly requested: BrnPortalRequested<Container, Root>;
	readonly fallback: BrnPortalPlace<Container, Root>;
	readonly body: BrnPortalPlace<Container, Root>;
}

export type BrnPortalMountState<Container, Root, View, Positioner, Owner> =
	| { readonly kind: 'unmounted' }
	| { readonly kind: 'server' }
	| { readonly kind: 'mounting'; readonly place: BrnPortalPlace<Container, Root> }
	| {
			readonly kind: 'placed';
			readonly place: BrnPortalPlace<Container, Root>;
			readonly view: View;
	  }
	| {
			readonly kind: 'positioned';
			readonly place: BrnPortalPlace<Container, Root>;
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
	| { readonly type: 'move-positioned'; readonly positioner: Positioner; readonly to: Container };

export type BrnPortalMountResult = 'started' | 'moved' | 'kept' | 'ignored';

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
	switch (requested.kind) {
		case 'inherit': {
			return request.fallback;
		}
		case 'body': {
			return request.body;
		}
		case 'element': {
			return requested.connected ? { container: requested.container, root: requested.root } : request.fallback;
		}
	}
}

function moved<C, R, V, P, O>(state: Mounted<C, R, V, P, O>, place: BrnPortalPlace<C, R>): Step<C, R, V, P, O> {
	switch (state.kind) {
		case 'placed': {
			return {
				state: { ...state, place },
				commands: [{ type: 'move-placed', view: state.view, to: place.container }],
				result: 'moved',
			};
		}
		case 'positioned': {
			const move: Command<C, V, P, O> = { type: 'move-positioned', positioner: state.positioner, to: place.container };
			return { state: { ...state, place }, commands: [move], result: 'moved' };
		}
	}
}

function containerChanged<C, R, V, P, O>(
	state: Mounted<C, R, V, P, O>,
	request: BrnPortalRequest<C, R>,
): Step<C, R, V, P, O> {
	const place = brnPortalResolved(request);
	if (place.container === state.place.container) return ignored(state);
	if (place.root !== state.place.root) return { state, commands: [], result: 'kept' };
	return moved(state, place);
}

function changedWhile<C, R, V, P, O>(
	state: State<C, R, V, P, O>,
	request: BrnPortalRequest<C, R>,
): Step<C, R, V, P, O> {
	return brnPortalMountMoves(state) ? containerChanged(state, request) : ignored(state);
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
			if (!brnPortalMountStarts(state)) return ignored(state);
			return { state: { kind: 'mounting', place: brnPortalResolved(event) }, commands: [], result: 'started' };
		}
		case 'view-placed': {
			if (state.kind !== 'mounting') return ignored(state);
			return ignored({ kind: 'placed', place: state.place, view: event.view });
		}
		case 'view-positioned': {
			if (state.kind !== 'mounting') return ignored(state);
			const { view, positioner, owner } = event;
			return ignored({ kind: 'positioned', place: state.place, view, positioner, owner });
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

export function brnPortalMountStarts<C, R, V, P, O>(state: State<C, R, V, P, O>): boolean {
	return state.kind === 'unmounted';
}

export function brnPortalMountMoves<C, R, V, P, O>(state: State<C, R, V, P, O>): state is Mounted<C, R, V, P, O> {
	return state.kind === 'placed' || state.kind === 'positioned';
}
