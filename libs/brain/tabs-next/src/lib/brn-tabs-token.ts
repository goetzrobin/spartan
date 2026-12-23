import { inject, InjectionToken, type OutputEmitterRef, type Signal } from '@angular/core';
import type { BrnProgramOutcome } from '@spartan-ng/brain/core';
import type { BrnTabsEvent } from './model/brn-tabs-events';
import type {
	BrnTabsActivationDirection,
	BrnTabsChangeReason,
	BrnTabsCommand,
	BrnTabsPlacement,
	BrnTabsState,
} from './model/brn-tabs-model';
import type { BrnTabsPagingEvent, BrnTabsPagingMetrics, BrnTabsPagingState } from './model/brn-tabs-paging-model';

export interface BrnTabsTabRef {
	readonly element: HTMLElement;
	markActive(active: boolean): void;
}

export interface BrnTabsPanelRef {
	readonly element: HTMLElement;
}

export interface BrnTabsPresenceRef {
	mount(): void;
	render(): void;
	unmount(): void;
}

export interface BrnTabsPagingRef {
	readonly state: Signal<BrnTabsPagingState>;
	send(event: BrnTabsPagingEvent<HTMLElement>): void;
	metrics(): BrnTabsPagingMetrics | null;
}

export interface BrnTabsPagingOutputs {
	readonly selectFocusedIndex: OutputEmitterRef<number>;
	readonly indexFocused: OutputEmitterRef<number>;
}

export interface BrnTabsListHost {
	readonly element: HTMLElement;
}

export interface BrnTabsListRef extends BrnTabsListHost {
	reveal(label: HTMLElement): void;
	keyActivated(index: number): void;
}

export interface BrnTabsDomParts {
	readonly tab: BrnTabsTabRef;
	readonly panel: BrnTabsPanelRef;
	readonly presence: BrnTabsPresenceRef;
	readonly list: BrnTabsListRef;
	readonly value: unknown;
	readonly source: Event;
}

export type BrnTabsMachine = BrnTabsState<BrnTabsDomParts>;
export type BrnTabsMessage = BrnTabsEvent<BrnTabsDomParts>;
export type BrnTabsEffect = BrnTabsCommand<BrnTabsDomParts>;

export interface BrnTabsChangeDetails<T = unknown> {
	readonly value: T | null;
	readonly reason: BrnTabsChangeReason;
	readonly activationDirection: BrnTabsActivationDirection;
	readonly event: Event;
	cancel(): void;
}

export interface BrnTabsRootRef {
	readonly machine: Signal<BrnTabsMachine>;
	send(event: BrnTabsMessage): BrnProgramOutcome<null>;
	placements(): readonly BrnTabsPlacement<BrnTabsDomParts>[];
}

export type BrnTabsPart = 'list' | 'trigger' | 'panel' | 'presence' | 'indicator' | 'paginated list';

export const BRN_TABS_ROOT = new InjectionToken<BrnTabsRootRef>('BrnTabs');
export const BRN_TABS_LIST = new InjectionToken<BrnTabsListHost>('BrnTabsList');

export function brnTabsParent(part: BrnTabsPart): BrnTabsRootRef {
	const root = inject(BRN_TABS_ROOT, { optional: true });
	if (root === null) {
		throw new Error(
			`BrnTabs: the tabs ${part} must be placed inside an element with brnTabs. ` +
				'It reads its state from that element. ' +
				`Fix: wrap the ${part} in an element with \`brnTabs\`.`,
		);
	}
	return root;
}

export function brnTabsListParent(part: BrnTabsPart): BrnTabsListHost {
	const list = inject(BRN_TABS_LIST, { optional: true });
	if (list === null) {
		throw new Error(
			`BrnTabsList: the tabs ${part} must be placed inside an element with brnTabsList. ` +
				'It reads its state from that element. ' +
				`Fix: wrap the ${part} in an element with \`brnTabsList\`.`,
		);
	}
	return list;
}

export const BRN_TABS_PAGING = new InjectionToken<BrnTabsPagingRef>('BrnTabsPaging');
export const BRN_TABS_PAGING_OUTPUTS = new InjectionToken<BrnTabsPagingOutputs>('BrnTabsPagingOutputs');
