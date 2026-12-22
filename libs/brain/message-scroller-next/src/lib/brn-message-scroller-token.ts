import { booleanAttribute, inject, InjectionToken, type Provider, type Signal } from '@angular/core';
import { brnConfig, brnMs, type BrnProgramOutcome, brnPx } from '@spartan-ng/brain/core';
import type {
	BrnMessageScrollerBehavior,
	BrnMessageScrollerCommand,
	BrnMessageScrollerDefaultScrollPosition,
	BrnMessageScrollerEdge,
	BrnMessageScrollerEvent,
	BrnMessageScrollerMeasured,
	BrnMessageScrollerMeasurement,
	BrnMessageScrollerOutsideEvent,
	BrnMessageScrollerReleasedRoom,
	BrnMessageScrollerScrollable,
	BrnMessageScrollerScrollAlign,
	BrnMessageScrollerSettings,
	BrnMessageScrollerState,
	BrnMessageScrollerVisibilityState,
} from './model/brn-message-scroller-model';
import { BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS } from './model/brn-message-scroller-model';

export type BrnMessageScrollerMachine = BrnMessageScrollerState<HTMLElement, IntersectionObserver>;
export type BrnMessageScrollerMessage = BrnMessageScrollerEvent<HTMLElement, IntersectionObserver>;
export type BrnMessageScrollerEffect = BrnMessageScrollerCommand<HTMLElement, IntersectionObserver>;
export type BrnMessageScrollerProbe = BrnMessageScrollerMeasurement<HTMLElement>;
export type BrnMessageScrollerSnapshot = BrnMessageScrollerMeasured<HTMLElement>;
export type BrnMessageScrollerOutcome = BrnProgramOutcome<boolean>;

export const BRN_MESSAGE_SCROLLER_AUTOSCROLLING_CLEAR_DELAY = brnMs(180);

export interface BrnMessageScrollerScrollOptions {
	readonly align?: BrnMessageScrollerScrollAlign;
	readonly behavior?: BrnMessageScrollerBehavior;
	readonly scrollMargin?: number;
}

export interface BrnMessageScrollerConfig {
	readonly autoScroll: boolean;
	readonly defaultScrollPosition: BrnMessageScrollerDefaultScrollPosition;
	readonly scrollEdgeThreshold: number;
	readonly scrollPreviousItemPeek: number;
	readonly scrollMargin: number;
	readonly releasedRoom: BrnMessageScrollerReleasedRoom;
}

export const BRN_MESSAGE_SCROLLER_DEFAULTS: BrnMessageScrollerConfig = BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS;

const messageScrollerConfig = brnConfig<BrnMessageScrollerConfig>(
	'BrnMessageScrollerConfig',
	BRN_MESSAGE_SCROLLER_DEFAULTS,
);

export function provideBrnMessageScrollerConfig(config: Partial<BrnMessageScrollerConfig>): Provider {
	return messageScrollerConfig.provide(config);
}

export function injectBrnMessageScrollerConfig(): BrnMessageScrollerConfig {
	return messageScrollerConfig.inject();
}

export function brnMessageScrollerSettings(config: BrnMessageScrollerConfig): BrnMessageScrollerSettings {
	return {
		autoScroll: config.autoScroll,
		defaultScrollPosition: config.defaultScrollPosition,
		scrollEdgeThreshold: brnPx(config.scrollEdgeThreshold),
		scrollPreviousItemPeek: brnPx(config.scrollPreviousItemPeek),
		scrollMargin: brnPx(config.scrollMargin),
		releasedRoom: config.releasedRoom,
	};
}

export function brnMessageScrollerFlag(value: unknown): boolean | undefined {
	return value === undefined || value === null ? undefined : booleanAttribute(value);
}

export function brnMessageScrollerPixels(value: unknown): number | undefined {
	if (value === undefined || value === null || value === '') return undefined;
	const pixels = typeof value === 'number' ? value : Number(value);
	if (!Number.isFinite(pixels)) {
		throw new RangeError(
			`BrnMessageScrollerProvider: a pixel input must be a finite number, got "${String(value)}". ` +
				'The scroller adds it to scroll offsets. ' +
				'Fix: pass a number such as `8`, or leave the input unset for the default.',
		);
	}
	return pixels;
}

const POSITIONS: readonly BrnMessageScrollerDefaultScrollPosition[] = ['start', 'end', 'last-anchor'];

export function brnMessageScrollerPosition(value: unknown): BrnMessageScrollerDefaultScrollPosition | undefined {
	if (value === undefined || value === null) return undefined;
	const position = POSITIONS.find((candidate) => candidate === value);
	if (position === undefined) {
		throw new Error(
			`BrnMessageScrollerProvider: defaultScrollPosition must be start, end or last-anchor, got "${String(value)}". ` +
				'It decides where a transcript opens on its first non-empty render. ' +
				'Fix: set `defaultScrollPosition` to `start`, `end` or `last-anchor`.',
		);
	}
	return position;
}

const RELEASED_ROOMS: readonly BrnMessageScrollerReleasedRoom[] = ['drain', 'keep'];

export function brnMessageScrollerReleasedRoom(value: unknown): BrnMessageScrollerReleasedRoom | undefined {
	if (value === undefined || value === null) return undefined;
	const releasedRoom = RELEASED_ROOMS.find((candidate) => candidate === value);
	if (releasedRoom === undefined) {
		throw new Error(
			`BrnMessageScrollerProvider: releasedRoom must be drain or keep, got "${String(value)}". ` +
				'It decides what happens to the room below a turn once the reader scrolls away from it. ' +
				'Fix: set `releasedRoom` to `drain` or `keep`.',
		);
	}
	return releasedRoom;
}

const EDGES: readonly BrnMessageScrollerEdge[] = ['start', 'end'];

export function brnMessageScrollerEdge(value: unknown): BrnMessageScrollerEdge | undefined {
	if (value === undefined || value === null) return undefined;
	const edge = EDGES.find((candidate) => candidate === value);
	if (edge === undefined) {
		throw new Error(
			`BrnMessageScrollerButton: direction must be start or end, got "${String(value)}". ` +
				'The button scrolls the transcript toward that edge. ' +
				'Fix: set `direction` to `start` or `end`.',
		);
	}
	return edge;
}

const BEHAVIORS: readonly BrnMessageScrollerBehavior[] = ['auto', 'smooth', 'instant'];

export function brnMessageScrollerBehavior(value: unknown): BrnMessageScrollerBehavior | undefined {
	if (value === undefined || value === null) return undefined;
	const behavior = BEHAVIORS.find((candidate) => candidate === value);
	if (behavior === undefined) {
		throw new Error(
			`BrnMessageScrollerButton: behavior must be auto, smooth or instant, got "${String(value)}". ` +
				'It is the native scroll behavior of the jump. ' +
				'Fix: set `behavior` to `auto`, `smooth` or `instant`.',
		);
	}
	return behavior;
}

export interface BrnMessageScroller {
	readonly scrollable: Signal<BrnMessageScrollerScrollable>;
	readonly visibility: Signal<BrnMessageScrollerVisibilityState>;
	readonly autoscrolling: Signal<boolean>;
	scrollToMessage(messageId: string, options?: BrnMessageScrollerScrollOptions): boolean;
	scrollToEnd(options?: BrnMessageScrollerScrollOptions): boolean;
	scrollToStart(options?: BrnMessageScrollerScrollOptions): boolean;
	observeVisibility(): void;
	unobserveVisibility(): void;
	send(event: BrnMessageScrollerOutsideEvent): BrnMessageScrollerOutcome;
}

export const BRN_MESSAGE_SCROLLER = new InjectionToken<BrnMessageScroller>('BRN_MESSAGE_SCROLLER');

export function injectBrnMessageScroller(): BrnMessageScroller {
	const scroller = inject(BRN_MESSAGE_SCROLLER, { optional: true });
	if (scroller === null) {
		throw new Error(
			'injectBrnMessageScroller must be called inside an element with brnMessageScrollerProvider. ' +
				'It returns the commands and the scroll state of that provider. ' +
				'Fix: call it from a part or a component placed inside an element with `brnMessageScrollerProvider`.',
		);
	}
	return scroller;
}
