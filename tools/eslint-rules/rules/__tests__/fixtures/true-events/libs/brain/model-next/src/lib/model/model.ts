export type BrnModelEvent = { type: 'press' } | { type: 'release' } | { type: 'timer-elapsed' };
export type BrnModelOutsideEvent = Extract<BrnModelEvent, { type: 'press' | 'release' }>;

export type BrnClosedEvent = { type: 'measured' } | { type: 'destroyed' };
export type BrnClosedOutsideEvent = never;

export type BrnGenericEvent<Panel> =
	| { readonly type: 'pressed'; readonly panel: Panel }
	| { readonly type: 'measured' }
	| ({ readonly type: 'left' } & ({ readonly via: 'hover' } | { readonly via: 'focus' }));
export type BrnGenericOutsideEvent<Panel> = Extract<BrnGenericEvent<Panel>, { type: 'pressed' | 'left' }>;

export type BrnBareEvent = { type: 'tick' };

export interface BrnModel {
	send(event: BrnModelEvent): void;
}
export interface BrnClosed {
	send(event: BrnClosedEvent): void;
}
export interface BrnGeneric<Panel> {
	send(event: BrnGenericEvent<Panel>): void;
}
export interface BrnBare {
	send(event: BrnBareEvent): void;
}
