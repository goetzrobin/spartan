import { InjectionToken, type Provider, type Signal } from '@angular/core';
import type { BrnProgramOutcome, BrnTextDirection } from '@spartan-ng/brain/core';
import type {
	BrnCompositeEvent,
	BrnCompositeGridItemSize,
	BrnCompositeItemInputs,
	BrnCompositeLoopTarget,
	BrnCompositeModifierKey,
	BrnCompositeOrientation,
	BrnCompositeResult,
	BrnCompositeState,
} from './model/brn-composite-model';

export type BrnCompositeField = HTMLInputElement | HTMLTextAreaElement;

export interface BrnCompositeItemRef {
	readonly element: HTMLElement;
	readonly label: Signal<string | null | undefined>;
	readonly labelElement: Signal<HTMLElement | undefined>;
	readonly metadata: Signal<unknown>;
	readonly index: Signal<number>;
	readonly highlighted: Signal<boolean>;
	changeInputs(inputs: Partial<BrnCompositeItemInputs>): void;
}

export type BrnCompositeOutcome = BrnProgramOutcome<BrnCompositeResult>;

export interface BrnCompositeRootRef {
	readonly state: Signal<BrnCompositeState<BrnCompositeItemRef>>;
	readonly items: Signal<readonly (BrnCompositeItemRef | null)[]>;
	readonly currentIndex: Signal<number>;
	readonly highlightedItem: Signal<BrnCompositeItemRef | null>;
	readonly inert: Signal<boolean>;
	send(event: BrnCompositeEvent<BrnCompositeItemRef, BrnCompositeField>): BrnCompositeOutcome;
	indexOf(item: BrnCompositeItemRef): number;
	connected(): boolean;
	observe(): void;
	syncTabStop(): void;
	highlight(index: number): void;
	relayKeyboardEvent(event: KeyboardEvent): void;
	labels(): readonly (string | null)[];
}

export interface BrnCompositeConfig {
	readonly orientation?: () => BrnCompositeOrientation;
	readonly direction?: () => BrnTextDirection | null;
	readonly loopFocus?: () => boolean;
	readonly enableHomeAndEndKeys?: () => boolean;
	readonly stopEventPropagation?: () => boolean;
	readonly modifierKeys?: () => readonly BrnCompositeModifierKey[];
	readonly highlightItemOnHover?: () => boolean;
	readonly disabled?: () => boolean;
	readonly cols?: () => number;
	readonly dense?: () => boolean;
	readonly itemSizes?: () => readonly BrnCompositeGridItemSize[] | null;
	readonly loopTarget?: () => BrnCompositeLoopTarget | null;
}

export const BRN_COMPOSITE_ROOT = new InjectionToken<BrnCompositeRootRef>('BrnCompositeRoot');

export const BRN_COMPOSITE_CONFIG = new InjectionToken<BrnCompositeConfig>('BrnCompositeConfig');

export function provideBrnCompositeConfig(config: () => BrnCompositeConfig): Provider {
	return { provide: BRN_COMPOSITE_CONFIG, useFactory: config };
}
