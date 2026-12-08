import { inject, InjectionToken, type Signal } from '@angular/core';
import type { BrnProgramOutcome } from '@spartan-ng/brain/core';
import type {
	BrnTabsActivationDirection,
	BrnTabsChangeReason,
	BrnTabsCommand,
	BrnTabsEvent,
	BrnTabsPlacement,
	BrnTabsState,
} from './model/brn-tabs-model';

export interface BrnTabsTabRef {
	readonly element: HTMLElement;
	markActive(active: boolean): void;
}

export interface BrnTabsPanelRef {
	readonly element: HTMLElement;
}

export interface BrnTabsPresenceRef {
	mount(): void;
	unmount(): void;
}

export interface BrnTabsListRef {
	readonly element: HTMLElement;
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

export type BrnTabsPart = 'list' | 'trigger' | 'content' | 'presence' | 'indicator' | 'paginated list';

export const BRN_TABS_ROOT = new InjectionToken<BrnTabsRootRef>('BrnTabs');
export const BRN_TABS_LIST = new InjectionToken<BrnTabsListRef>('BrnTabsList');

export function brnTabsParent(part: BrnTabsPart): BrnTabsRootRef {
	const root = inject(BRN_TABS_ROOT, { optional: true });
	if (root === null) {
		throw new Error(`BrnTabs: the tabs ${part} must be placed inside an element with brnTabs.`);
	}
	return root;
}

export function brnTabsListParent(part: BrnTabsPart): BrnTabsListRef {
	const list = inject(BRN_TABS_LIST, { optional: true });
	if (list === null) {
		throw new Error(`BrnTabsList: the tabs ${part} must be placed inside an element with brnTabsList.`);
	}
	return list;
}

export interface BrnTabsPagingRef {
	reveal(label: HTMLElement): void;
}

export const BRN_TABS_PAGING = new InjectionToken<BrnTabsPagingRef>('BrnTabsPaginatedList');
