import { off, unmounted } from './brn-tooltip-cursor-closed';
import {
	ANCHORED,
	IDLE,
	LISTEN,
	openedAt,
	step,
	STOP,
	type BrnTooltipCursorAt,
	type BrnTooltipCursorStep,
	type Event,
	type Mounted,
	type Moved,
	type Opened,
	type State,
	type Still,
	type Tracking,
} from './brn-tooltip-cursor-types';

export {
	brnTooltipCursorOff,
	type BrnTooltipCursorAt,
	type BrnTooltipCursorCommand,
	type BrnTooltipCursorEvent,
	type BrnTooltipCursorState,
	type BrnTooltipCursorStep,
	type BrnTooltipOpenedVia,
} from './brn-tooltip-cursor-types';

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
