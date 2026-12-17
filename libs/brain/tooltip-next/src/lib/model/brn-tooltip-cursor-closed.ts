import {
	ANCHORED,
	IDLE,
	LISTEN,
	openedAt,
	step,
	type BrnTooltipCursorStep,
	type Event,
	type Off,
	type Opened,
	type State,
	type Unmounted,
} from './brn-tooltip-cursor-types';

export function trackedFromOff<Element>(state: Off<Element>): BrnTooltipCursorStep<Element> {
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

export function offOpened<Element>(event: Opened<Element>): State<Element> {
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

export function offCloseStarted<Element>(state: Off<Element>): State<Element> {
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

export function off<Element>(state: Off<Element>, event: Event<Element>): BrnTooltipCursorStep<Element> {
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

export function openedUnmounted<Element>(
	state: Unmounted<Element>,
	event: Opened<Element>,
): BrnTooltipCursorStep<Element> {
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

export function unmounted<Element>(state: Unmounted<Element>, event: Event<Element>): BrnTooltipCursorStep<Element> {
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
