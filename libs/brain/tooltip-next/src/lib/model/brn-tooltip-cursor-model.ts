export interface BrnTooltipCursorAt<Element> {
	readonly element: Element;
	readonly x: number;
	readonly y: number;
}

export type BrnTooltipCursorState<Element> =
	| { readonly kind: 'off' }
	| { readonly kind: 'off-at-trigger' }
	| { readonly kind: 'off-at-cursor'; readonly element: Element }
	| { readonly kind: 'idle' }
	| { readonly kind: 'aimed'; readonly point: BrnTooltipCursorAt<Element> }
	| { readonly kind: 'anchored-to-trigger' }
	| { readonly kind: 'listening'; readonly element: Element }
	| { readonly kind: 'parked-at-trigger'; readonly element: Element }
	| { readonly kind: 'following'; readonly point: BrnTooltipCursorAt<Element> }
	| { readonly kind: 'parked'; readonly point: BrnTooltipCursorAt<Element> };

export type BrnTooltipOpenedVia = 'pointer' | 'focus' | 'program';

export type BrnTooltipCursorEvent<Element> =
	| { readonly type: 'axis-changed'; readonly tracked: boolean }
	| { readonly type: 'pointer-on-trigger'; readonly point: BrnTooltipCursorAt<Element> }
	| {
			readonly type: 'pointer-moved';
			readonly x: number;
			readonly y: number;
			readonly overPopup: boolean;
			readonly mouse: boolean;
	  }
	| { readonly type: 'opened'; readonly via: BrnTooltipOpenedVia; readonly element: Element | null }
	| { readonly type: 'close-started' }
	| { readonly type: 'closed'; readonly kept: boolean };

export type BrnTooltipCursorCommand = { readonly type: 'listen-pointer' } | { readonly type: 'stop-listening' };

export interface BrnTooltipCursorStep<Element> {
	readonly state: BrnTooltipCursorState<Element>;
	readonly commands: readonly BrnTooltipCursorCommand[];
}

type State<Element> = BrnTooltipCursorState<Element>;
type Event<Element> = BrnTooltipCursorEvent<Element>;
type Kind<Element, Name extends State<Element>['kind']> = Extract<State<Element>, { kind: Name }>;
type Off<Element> = Kind<Element, 'off' | 'off-at-trigger' | 'off-at-cursor'>;
type Unmounted<Element> = Kind<Element, 'idle' | 'aimed'>;
type Still<Element> = Kind<Element, 'anchored-to-trigger' | 'parked-at-trigger' | 'parked'>;
type Tracking<Element> = Kind<Element, 'listening' | 'following'>;
type Opened<Element> = Extract<Event<Element>, { type: 'opened' }>;
type Moved<Element> = Extract<Event<Element>, { type: 'pointer-moved' }>;

const LISTEN: readonly BrnTooltipCursorCommand[] = [{ type: 'listen-pointer' }];
const STOP: readonly BrnTooltipCursorCommand[] = [{ type: 'stop-listening' }];
const IDLE = { kind: 'idle' } as const;
const ANCHORED = { kind: 'anchored-to-trigger' } as const;

export function brnTooltipCursorOff<Element>(): State<Element> {
	return { kind: 'off' };
}

function step<Element>(state: State<Element>, commands: readonly BrnTooltipCursorCommand[] = []) {
	return { state, commands } satisfies BrnTooltipCursorStep<Element>;
}

function openedOff<Element>(event: Opened<Element>): State<Element> {
	if (event.via === 'focus' || event.element === null) return { kind: 'off-at-trigger' };
	return { kind: 'off-at-cursor', element: event.element };
}

function off<Element>(state: Off<Element>, event: Event<Element>): BrnTooltipCursorStep<Element> {
	switch (event.type) {
		case 'axis-changed': {
			if (!event.tracked) return step(state);
			if (state.kind === 'off') return step(IDLE);
			if (state.kind === 'off-at-trigger') return step(ANCHORED);
			return step({ kind: 'listening', element: state.element }, LISTEN);
		}
		case 'pointer-on-trigger':
		case 'pointer-moved': {
			return step(state);
		}
		case 'opened': {
			return step(openedOff(event));
		}
		case 'close-started': {
			return step(state.kind === 'off-at-trigger' ? { kind: 'off' } : state);
		}
		case 'closed': {
			return step(event.kept ? state : { kind: 'off' });
		}
	}
}

function opened<Element>(state: Unmounted<Element>, event: Opened<Element>): BrnTooltipCursorStep<Element> {
	if (event.via === 'focus') return step(ANCHORED);
	if (state.kind === 'aimed') return step({ kind: 'following', point: state.point }, LISTEN);
	if (event.element === null) return step(ANCHORED);
	return step({ kind: 'listening', element: event.element }, LISTEN);
}

function unmounted<Element>(state: Unmounted<Element>, event: Event<Element>): BrnTooltipCursorStep<Element> {
	switch (event.type) {
		case 'axis-changed': {
			return step(event.tracked ? state : { kind: 'off' });
		}
		case 'pointer-on-trigger': {
			return step({ kind: 'aimed', point: event.point });
		}
		case 'pointer-moved':
		case 'close-started':
		case 'closed': {
			return step(state);
		}
		case 'opened': {
			return opened(state, event);
		}
	}
}

function offFrom<Element>(state: Still<Element> | Tracking<Element>): State<Element> {
	switch (state.kind) {
		case 'anchored-to-trigger': {
			return { kind: 'off-at-trigger' };
		}
		case 'listening':
		case 'parked-at-trigger': {
			return { kind: 'off-at-cursor', element: state.element };
		}
		case 'following':
		case 'parked': {
			return { kind: 'off-at-cursor', element: state.point.element };
		}
	}
}

function hiddenFrom<Element>(state: Still<Element> | Tracking<Element>): State<Element> {
	return state.kind === 'following' || state.kind === 'parked' ? { kind: 'aimed', point: state.point } : IDLE;
}

function still<Element>(state: Still<Element>, event: Event<Element>): BrnTooltipCursorStep<Element> {
	switch (event.type) {
		case 'axis-changed': {
			return step(event.tracked ? state : offFrom(state));
		}
		case 'pointer-on-trigger': {
			if (state.kind === 'anchored-to-trigger') return step(state);
			return step({ kind: 'following', point: event.point }, LISTEN);
		}
		case 'pointer-moved': {
			return step(state);
		}
		case 'opened': {
			if (event.via === 'focus') return step(ANCHORED);
			if (state.kind !== 'anchored-to-trigger' || event.element === null) return step(state);
			return step({ kind: 'listening', element: event.element }, LISTEN);
		}
		case 'close-started': {
			return step(state.kind === 'anchored-to-trigger' ? IDLE : state);
		}
		case 'closed': {
			return step(event.kept ? state : hiddenFrom(state));
		}
	}
}

function moved<Element>(state: Tracking<Element>, event: Moved<Element>): BrnTooltipCursorStep<Element> {
	if (!event.mouse) return step(state);
	const element = state.kind === 'listening' ? state.element : state.point.element;
	if (!event.overPopup) return step({ kind: 'following', point: { element, x: event.x, y: event.y } });
	if (state.kind === 'following') return step({ kind: 'parked', point: state.point }, STOP);
	return step({ kind: 'parked-at-trigger', element }, STOP);
}

function tracking<Element>(state: Tracking<Element>, event: Event<Element>): BrnTooltipCursorStep<Element> {
	switch (event.type) {
		case 'axis-changed': {
			return event.tracked ? step(state) : step(offFrom(state), STOP);
		}
		case 'pointer-on-trigger': {
			return step({ kind: 'following', point: event.point });
		}
		case 'pointer-moved': {
			return moved(state, event);
		}
		case 'opened': {
			return event.via === 'focus' ? step(ANCHORED, STOP) : step(state);
		}
		case 'close-started': {
			return step(state);
		}
		case 'closed': {
			return event.kept ? step(state) : step(hiddenFrom(state), STOP);
		}
	}
}

export function nextBrnTooltipCursorState<Element>(
	state: State<Element>,
	event: Event<Element>,
): BrnTooltipCursorStep<Element> {
	switch (state.kind) {
		case 'off':
		case 'off-at-trigger':
		case 'off-at-cursor': {
			return off(state, event);
		}
		case 'idle':
		case 'aimed': {
			return unmounted(state, event);
		}
		case 'anchored-to-trigger':
		case 'parked-at-trigger':
		case 'parked': {
			return still(state, event);
		}
		case 'listening':
		case 'following': {
			return tracking(state, event);
		}
	}
}

export function brnTooltipCursorPoint<Element>(state: State<Element>): BrnTooltipCursorAt<Element> | null {
	switch (state.kind) {
		case 'aimed':
		case 'following':
		case 'parked': {
			return state.point;
		}
		case 'off':
		case 'off-at-trigger':
		case 'off-at-cursor':
		case 'idle':
		case 'anchored-to-trigger':
		case 'listening':
		case 'parked-at-trigger': {
			return null;
		}
	}
}
