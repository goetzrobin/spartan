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
type Mounted<Element> = Still<Element> | Tracking<Element>;
type Opened<Element> = Extract<Event<Element>, { type: 'opened' }>;
type Moved<Element> = Extract<Event<Element>, { type: 'pointer-moved' }>;

type BrnTooltipOpenedAt<Element> =
	{ readonly kind: 'at-trigger' } | { readonly kind: 'at-cursor'; readonly element: Element };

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

function openedAt<Element>(event: Opened<Element>): BrnTooltipOpenedAt<Element> {
	switch (event.via) {
		case 'focus': {
			return { kind: 'at-trigger' };
		}
		case 'pointer':
		case 'program': {
			return event.element === null ? { kind: 'at-trigger' } : { kind: 'at-cursor', element: event.element };
		}
	}
}

function trackedFromOff<Element>(state: Off<Element>): BrnTooltipCursorStep<Element> {
	switch (state.kind) {
		case 'off': {
			return step(IDLE);
		}
		case 'off-at-trigger': {
			return step(ANCHORED);
		}
		case 'off-at-cursor': {
			return step({ kind: 'listening', element: state.element }, LISTEN);
		}
	}
}

function offOpened<Element>(event: Opened<Element>): State<Element> {
	const at = openedAt(event);
	switch (at.kind) {
		case 'at-trigger': {
			return { kind: 'off-at-trigger' };
		}
		case 'at-cursor': {
			return { kind: 'off-at-cursor', element: at.element };
		}
	}
}

function offCloseStarted<Element>(state: Off<Element>): State<Element> {
	switch (state.kind) {
		case 'off-at-trigger': {
			return { kind: 'off' };
		}
		case 'off':
		case 'off-at-cursor': {
			return state;
		}
	}
}

function off<Element>(state: Off<Element>, event: Event<Element>): BrnTooltipCursorStep<Element> {
	switch (event.type) {
		case 'axis-changed': {
			return event.tracked ? trackedFromOff(state) : step(state);
		}
		case 'pointer-on-trigger':
		case 'pointer-moved': {
			return step(state);
		}
		case 'opened': {
			return step(offOpened(event));
		}
		case 'close-started': {
			return step(offCloseStarted(state));
		}
		case 'closed': {
			return step(event.kept ? state : { kind: 'off' });
		}
	}
}

function openedUnmounted<Element>(state: Unmounted<Element>, event: Opened<Element>): BrnTooltipCursorStep<Element> {
	if (event.via === 'focus') return step(ANCHORED);
	switch (state.kind) {
		case 'aimed': {
			return step({ kind: 'following', point: state.point }, LISTEN);
		}
		case 'idle': {
			const at = openedAt(event);
			switch (at.kind) {
				case 'at-trigger': {
					return step(ANCHORED);
				}
				case 'at-cursor': {
					return step({ kind: 'listening', element: at.element }, LISTEN);
				}
			}
		}
	}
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
			return openedUnmounted(state, event);
		}
	}
}

function offFrom<Element>(state: Mounted<Element>): State<Element> {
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

function hiddenFrom<Element>(state: Mounted<Element>): State<Element> {
	switch (state.kind) {
		case 'following':
		case 'parked': {
			return { kind: 'aimed', point: state.point };
		}
		case 'anchored-to-trigger':
		case 'listening':
		case 'parked-at-trigger': {
			return IDLE;
		}
	}
}

function movedTo<Element>(
	state: Exclude<Mounted<Element>, { kind: 'anchored-to-trigger' }>,
	element: Element,
): State<Element> {
	switch (state.kind) {
		case 'listening':
		case 'parked-at-trigger': {
			return { kind: state.kind, element };
		}
		case 'following':
		case 'parked': {
			return { kind: state.kind, point: { ...state.point, element } };
		}
	}
}

function closeStarted<Element>(state: Mounted<Element>): State<Element> {
	switch (state.kind) {
		case 'anchored-to-trigger': {
			return IDLE;
		}
		case 'listening':
		case 'parked-at-trigger':
		case 'following':
		case 'parked': {
			return state;
		}
	}
}

type OnTrigger<Element> = Extract<Event<Element>, { type: 'pointer-on-trigger' }>;

function aimedOnTrigger<Element>(state: Still<Element>, event: OnTrigger<Element>): BrnTooltipCursorStep<Element> {
	switch (state.kind) {
		case 'anchored-to-trigger': {
			return step(state);
		}
		case 'parked-at-trigger':
		case 'parked': {
			return step({ kind: 'following', point: event.point }, LISTEN);
		}
	}
}

function reopenedStill<Element>(state: Still<Element>, event: Opened<Element>): BrnTooltipCursorStep<Element> {
	const at = openedAt(event);
	switch (at.kind) {
		case 'at-trigger': {
			return step(event.via === 'focus' ? ANCHORED : state);
		}
		case 'at-cursor': {
			switch (state.kind) {
				case 'anchored-to-trigger': {
					return step({ kind: 'listening', element: at.element }, LISTEN);
				}
				case 'parked-at-trigger':
				case 'parked': {
					return step(movedTo(state, at.element));
				}
			}
		}
	}
}

function still<Element>(state: Still<Element>, event: Event<Element>): BrnTooltipCursorStep<Element> {
	switch (event.type) {
		case 'axis-changed': {
			return step(event.tracked ? state : offFrom(state));
		}
		case 'pointer-on-trigger': {
			return aimedOnTrigger(state, event);
		}
		case 'pointer-moved': {
			return step(state);
		}
		case 'opened': {
			return reopenedStill(state, event);
		}
		case 'close-started': {
			return step(closeStarted(state));
		}
		case 'closed': {
			return step(event.kept ? state : hiddenFrom(state));
		}
	}
}

function elementOf<Element>(state: Tracking<Element>): Element {
	switch (state.kind) {
		case 'listening': {
			return state.element;
		}
		case 'following': {
			return state.point.element;
		}
	}
}

function overPopup<Element>(state: Tracking<Element>): BrnTooltipCursorStep<Element> {
	switch (state.kind) {
		case 'listening': {
			return step({ kind: 'parked-at-trigger', element: state.element }, STOP);
		}
		case 'following': {
			return step({ kind: 'parked', point: state.point }, STOP);
		}
	}
}

function moved<Element>(state: Tracking<Element>, event: Moved<Element>): BrnTooltipCursorStep<Element> {
	if (!event.mouse) return step(state);
	if (event.overPopup) return overPopup(state);
	return step({ kind: 'following', point: { element: elementOf(state), x: event.x, y: event.y } });
}

function reopenedTracking<Element>(state: Tracking<Element>, event: Opened<Element>): BrnTooltipCursorStep<Element> {
	if (event.via === 'focus') return step(ANCHORED, STOP);
	const at = openedAt(event);
	switch (at.kind) {
		case 'at-trigger': {
			return step(state);
		}
		case 'at-cursor': {
			return step(movedTo(state, at.element));
		}
	}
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
			return reopenedTracking(state, event);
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
