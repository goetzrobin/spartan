export interface BrnTooltipCursorAt<Element> {
	readonly element: Element;
	readonly x: number;
	readonly y: number;
}

export type BrnTooltipCursorState<Element> =
	| { readonly kind: 'off' }
	| { readonly kind: 'idle' }
	| { readonly kind: 'aimed'; readonly point: BrnTooltipCursorAt<Element> }
	| { readonly kind: 'anchored-to-trigger' }
	| { readonly kind: 'listening' }
	| { readonly kind: 'following'; readonly point: BrnTooltipCursorAt<Element> }
	| { readonly kind: 'parked'; readonly point: BrnTooltipCursorAt<Element> };

export type BrnTooltipOpenedVia = 'pointer' | 'focus' | 'program';

export type BrnTooltipCursorEvent<Element> =
	| { readonly type: 'axis-changed'; readonly tracked: boolean }
	| { readonly type: 'pointer-on-trigger'; readonly point: BrnTooltipCursorAt<Element> }
	| {
			readonly type: 'pointer-moved';
			readonly point: BrnTooltipCursorAt<Element>;
			readonly overPopup: boolean;
			readonly mouse: boolean;
	  }
	| { readonly type: 'opened'; readonly via: BrnTooltipOpenedVia }
	| { readonly type: 'closed'; readonly kept: boolean };

export type BrnTooltipCursorCommand = { readonly type: 'listen-pointer' } | { readonly type: 'stop-listening' };

export interface BrnTooltipCursorStep<Element> {
	readonly state: BrnTooltipCursorState<Element>;
	readonly commands: readonly BrnTooltipCursorCommand[];
}

type Listening<Element> = Extract<BrnTooltipCursorState<Element>, { kind: 'listening' | 'following' }>;
type Quiet<Element> = Exclude<BrnTooltipCursorState<Element>, { kind: 'off' | 'listening' | 'following' }>;
type PointerMoved<Element> = Extract<BrnTooltipCursorEvent<Element>, { type: 'pointer-moved' }>;

const LISTEN: readonly BrnTooltipCursorCommand[] = [{ type: 'listen-pointer' }];
const STOP: readonly BrnTooltipCursorCommand[] = [{ type: 'stop-listening' }];

export function brnTooltipCursorOff<Element>(): BrnTooltipCursorState<Element> {
	return { kind: 'off' };
}

function step<Element>(
	state: BrnTooltipCursorState<Element>,
	commands: readonly BrnTooltipCursorCommand[] = [],
): BrnTooltipCursorStep<Element> {
	return { state, commands };
}

function openedQuiet<Element>(state: Quiet<Element>, via: BrnTooltipOpenedVia): BrnTooltipCursorStep<Element> {
	if (via === 'focus') return step({ kind: 'anchored-to-trigger' });
	switch (state.kind) {
		case 'aimed': {
			return step({ kind: 'following', point: state.point }, LISTEN);
		}
		case 'idle':
		case 'anchored-to-trigger': {
			return step({ kind: 'listening' }, LISTEN);
		}
		case 'parked': {
			return step(state);
		}
	}
}

function quiet<Element>(state: Quiet<Element>, event: BrnTooltipCursorEvent<Element>): BrnTooltipCursorStep<Element> {
	switch (event.type) {
		case 'axis-changed': {
			return step(event.tracked ? state : { kind: 'off' });
		}
		case 'pointer-on-trigger': {
			if (state.kind === 'anchored-to-trigger') return step(state);
			if (state.kind === 'parked') return step({ kind: 'following', point: event.point }, LISTEN);
			return step({ kind: 'aimed', point: event.point });
		}
		case 'pointer-moved': {
			return step(state);
		}
		case 'opened': {
			return openedQuiet(state, event.via);
		}
		case 'closed': {
			if (state.kind === 'parked') return step(event.kept ? state : { kind: 'aimed', point: state.point });
			return step(state.kind === 'anchored-to-trigger' ? { kind: 'idle' } : state);
		}
	}
}

function moved<Element>(state: Listening<Element>, event: PointerMoved<Element>): BrnTooltipCursorStep<Element> {
	if (!event.mouse) return step(state);
	if (!event.overPopup) return step({ kind: 'following', point: event.point });
	return state.kind === 'following' ? step({ kind: 'parked', point: state.point }, STOP) : step({ kind: 'idle' }, STOP);
}

function listening<Element>(
	state: Listening<Element>,
	event: BrnTooltipCursorEvent<Element>,
): BrnTooltipCursorStep<Element> {
	switch (event.type) {
		case 'axis-changed': {
			return event.tracked ? step(state) : step({ kind: 'off' }, STOP);
		}
		case 'pointer-on-trigger': {
			return step({ kind: 'following', point: event.point });
		}
		case 'pointer-moved': {
			return moved(state, event);
		}
		case 'opened': {
			return event.via === 'focus' ? step({ kind: 'anchored-to-trigger' }, STOP) : step(state);
		}
		case 'closed': {
			if (event.kept) return step(state);
			return step(state.kind === 'following' ? { kind: 'aimed', point: state.point } : { kind: 'idle' }, STOP);
		}
	}
}

export function nextBrnTooltipCursorState<Element>(
	state: BrnTooltipCursorState<Element>,
	event: BrnTooltipCursorEvent<Element>,
): BrnTooltipCursorStep<Element> {
	switch (state.kind) {
		case 'off': {
			return step(event.type === 'axis-changed' && event.tracked ? { kind: 'idle' } : state);
		}
		case 'listening':
		case 'following': {
			return listening(state, event);
		}
		case 'idle':
		case 'aimed':
		case 'anchored-to-trigger':
		case 'parked': {
			return quiet(state, event);
		}
	}
}

export function brnTooltipCursorPoint<Element>(
	state: BrnTooltipCursorState<Element>,
): BrnTooltipCursorAt<Element> | null {
	switch (state.kind) {
		case 'aimed':
		case 'following':
		case 'parked': {
			return state.point;
		}
		case 'off':
		case 'idle':
		case 'anchored-to-trigger':
		case 'listening': {
			return null;
		}
	}
}
