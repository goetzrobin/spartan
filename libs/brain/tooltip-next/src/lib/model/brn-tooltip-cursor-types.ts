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

export type State<Element> = BrnTooltipCursorState<Element>;
export type Event<Element> = BrnTooltipCursorEvent<Element>;
export type Kind<Element, Name extends State<Element>['kind']> = Extract<State<Element>, { kind: Name }>;
export type Off<Element> = Kind<Element, 'off' | 'off-at-trigger' | 'off-at-cursor'>;
export type Unmounted<Element> = Kind<Element, 'idle' | 'aimed'>;
export type Still<Element> = Kind<Element, 'anchored-to-trigger' | 'parked-at-trigger' | 'parked'>;
export type Tracking<Element> = Kind<Element, 'listening' | 'following'>;
export type Mounted<Element> = Still<Element> | Tracking<Element>;
export type Opened<Element> = Extract<Event<Element>, { type: 'opened' }>;
export type Moved<Element> = Extract<Event<Element>, { type: 'pointer-moved' }>;

export type BrnTooltipOpenedAt<Element> =
	{ readonly kind: 'at-trigger' } | { readonly kind: 'at-cursor'; readonly element: Element };

export const LISTEN: readonly BrnTooltipCursorCommand[] = [{ type: 'listen-pointer' }];
export const STOP: readonly BrnTooltipCursorCommand[] = [{ type: 'stop-listening' }];
export const IDLE = { kind: 'idle' } as const;
export const ANCHORED = { kind: 'anchored-to-trigger' } as const;

export function brnTooltipCursorOff<Element>(): State<Element> {
	return { kind: 'off' };
}

export function step<Element>(state: State<Element>, commands: readonly BrnTooltipCursorCommand[] = []) {
	return { state, commands } satisfies BrnTooltipCursorStep<Element>;
}

export function openedAt<Element>(event: Opened<Element>): BrnTooltipOpenedAt<Element> {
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
