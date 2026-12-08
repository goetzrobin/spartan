import type { BrnActivationDirection, BrnPx, BrnTransitionPhase } from '@spartan-ng/brain/core';
import type { BrnOrientation } from '@spartan-ng/brain/resizable-next';

export type BrnTabsOrientation = BrnOrientation;
export type BrnTabsActivationDirection = BrnActivationDirection | 'none';
export type BrnTabsActivationMode = 'automatic' | 'manual';
export type BrnTabsControl = 'controlled' | 'uncontrolled';
export type BrnTabsChangeReason = 'none' | 'initial' | 'disabled' | 'missing';
export type BrnTabsPanelStatus = BrnTransitionPhase | 'idle';
export type BrnTabsMountPolicy = 'while-selected' | 'always' | 'once-selected';

export interface BrnTabsParts {
	readonly tab: unknown;
	readonly panel: unknown;
	readonly presence: unknown;
	readonly list: unknown;
	readonly value: unknown;
	readonly source: unknown;
}

export interface BrnTabsTabEntry<P extends BrnTabsParts> {
	readonly tab: P['tab'];
	readonly value: P['value'];
	readonly disabled: boolean;
	readonly id: string;
}

export interface BrnTabsPlacement<P extends BrnTabsParts> {
	readonly tab: P['tab'];
	readonly left: BrnPx;
	readonly top: BrnPx;
}

export interface BrnTabsSlot {
	readonly mounted: boolean;
	readonly status: BrnTabsPanelStatus;
	readonly since: number;
}

export interface BrnTabsPanelEntry<P extends BrnTabsParts> {
	readonly panel: P['panel'];
	readonly value: P['value'];
	readonly id: string;
	readonly presence: P['presence'] | null;
	readonly slot: BrnTabsSlot;
}

export interface BrnTabsPresenceEntry<P extends BrnTabsParts> {
	readonly presence: P['presence'];
	readonly value: P['value'];
	readonly policy: BrnTabsMountPolicy;
	readonly rendered: boolean;
	readonly slot: BrnTabsSlot;
}

export interface BrnTabsBox {
	readonly left: BrnPx;
	readonly right: BrnPx;
	readonly top: BrnPx;
	readonly bottom: BrnPx;
	readonly width: BrnPx;
	readonly height: BrnPx;
}

export type BrnTabsDirectionBasis<P extends BrnTabsParts> =
	{ readonly kind: 'settled' } | { readonly kind: 'awaiting-tab'; readonly from: P['value'] };

export type BrnTabsPress<P extends BrnTabsParts> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'pointer';
			readonly tab: P['tab'];
			readonly held: boolean;
			readonly primary: boolean;
			readonly activated: boolean;
	  };

export interface BrnTabsShared<P extends BrnTabsParts> {
	readonly value: P['value'] | null;
	readonly control: BrnTabsControl;
	readonly initialDefault: P['value'] | null;
	readonly notifiesInitial: boolean;
	readonly honorsDisabledDefault: boolean;
	readonly orientation: BrnTabsOrientation;
	readonly activationMode: BrnTabsActivationMode;
	readonly activateOnFocus: boolean | null;
	readonly list: P['list'] | null;
	readonly direction: BrnTabsActivationDirection;
	readonly basis: BrnTabsDirectionBasis<P>;
	readonly tabs: readonly BrnTabsTabEntry<P>[];
	readonly hadTabs: boolean;
	readonly settled: boolean;
	readonly panels: readonly BrnTabsPanelEntry<P>[];
	readonly presences: readonly BrnTabsPresenceEntry<P>[];
	readonly press: BrnTabsPress<P>;
	readonly indicators: number;
	readonly box: BrnTabsBox | null;
	readonly asks: number;
	readonly change: number;
}

export interface BrnTabsProposal<P extends BrnTabsParts> {
	readonly value: P['value'];
	readonly tab: P['tab'] | null;
	readonly direction: BrnTabsActivationDirection;
	readonly source: P['source'] | null;
}

export type BrnTabsState<P extends BrnTabsParts> =
	| (BrnTabsShared<P> & { readonly kind: 'unbound' })
	| (BrnTabsShared<P> & { readonly kind: 'resting' })
	| (BrnTabsShared<P> & {
			readonly kind: 'asking';
			readonly proposal: BrnTabsProposal<P>;
	  })
	| (BrnTabsShared<P> & { readonly kind: 'destroyed' });

export type BrnTabsWaitKind = 'starting-paint' | 'starting-frame' | 'ending-animations';

export interface BrnTabsWait<P extends BrnTabsParts> {
	readonly kind: BrnTabsWaitKind;
	readonly change: number;
	readonly owner: BrnTabsSlotOwner<P>;
}

export type BrnTabsSlotOwner<P extends BrnTabsParts> =
	| { readonly kind: 'panel'; readonly panel: P['panel'] }
	| { readonly kind: 'presence'; readonly presence: P['presence'] };

export type BrnTabsEvent<P extends BrnTabsParts> =
	| { readonly type: 'inputs-bound' }
	| {
			readonly type: 'value-input-changed';
			readonly value: P['value'] | null | undefined;
			readonly placements: readonly BrnTabsPlacement<P>[];
	  }
	| { readonly type: 'default-value-input-changed'; readonly value: P['value'] | null | undefined }
	| { readonly type: 'orientation-input-changed'; readonly orientation: BrnTabsOrientation }
	| { readonly type: 'activation-mode-input-changed'; readonly mode: BrnTabsActivationMode }
	| { readonly type: 'activate-on-focus-input-changed'; readonly value: boolean | null }
	| { readonly type: 'list-added'; readonly list: P['list'] }
	| { readonly type: 'list-removed'; readonly list: P['list'] }
	| {
			readonly type: 'tab-added';
			readonly tab: P['tab'];
			readonly value: P['value'];
			readonly disabled: boolean;
			readonly id: string;
	  }
	| {
			readonly type: 'tab-input-changed';
			readonly tab: P['tab'];
			readonly value: P['value'];
			readonly disabled: boolean;
			readonly id: string;
	  }
	| { readonly type: 'tab-removed'; readonly tab: P['tab'] }
	| {
			readonly type: 'parts-settled';
			readonly placements: readonly BrnTabsPlacement<P>[];
			readonly panels: readonly P['panel'][];
	  }
	| { readonly type: 'tab-pointer-down'; readonly tab: P['tab']; readonly primary: boolean }
	| { readonly type: 'pointer-ended' }
	| {
			readonly type: 'tab-focused';
			readonly tab: P['tab'];
			readonly source: P['source'];
			readonly placements: readonly BrnTabsPlacement<P>[];
	  }
	| {
			readonly type: 'tab-pressed';
			readonly tab: P['tab'];
			readonly source: P['source'];
			readonly pointer: boolean;
			readonly placements: readonly BrnTabsPlacement<P>[];
	  }
	| {
			readonly type: 'program-select';
			readonly value: P['value'];
			readonly placements: readonly BrnTabsPlacement<P>[];
	  }
	| { readonly type: 'change-cancelled'; readonly ask: number }
	| { readonly type: 'change-answered'; readonly ask: number }
	| {
			readonly type: 'panel-added';
			readonly panel: P['panel'];
			readonly value: P['value'];
			readonly id: string;
			readonly presence: P['presence'] | null;
	  }
	| {
			readonly type: 'panel-input-changed';
			readonly panel: P['panel'];
			readonly value: P['value'];
			readonly id: string;
	  }
	| { readonly type: 'panel-removed'; readonly panel: P['panel'] }
	| {
			readonly type: 'presence-added';
			readonly presence: P['presence'];
			readonly value: P['value'];
			readonly policy: BrnTabsMountPolicy;
	  }
	| {
			readonly type: 'presence-input-changed';
			readonly presence: P['presence'];
			readonly value: P['value'];
			readonly policy: BrnTabsMountPolicy;
	  }
	| { readonly type: 'presence-removed'; readonly presence: P['presence'] }
	| { readonly type: 'wait-ended'; readonly wait: BrnTabsWait<P> }
	| { readonly type: 'indicator-added' }
	| { readonly type: 'indicator-removed' }
	| { readonly type: 'layout-changed' }
	| { readonly type: 'indicator-measured'; readonly box: BrnTabsBox | null }
	| { readonly type: 'destroyed' };

export type BrnTabsOutsideEvent = never;

export type BrnTabsCommand<P extends BrnTabsParts> =
	| {
			readonly type: 'ask-change';
			readonly ask: number;
			readonly value: P['value'];
			readonly direction: BrnTabsActivationDirection;
			readonly source: P['source'] | null;
	  }
	| {
			readonly type: 'announce-change';
			readonly value: P['value'] | null;
			readonly reason: BrnTabsChangeReason;
	  }
	| { readonly type: 'emit-value-change'; readonly value: P['value'] | null }
	| { readonly type: 'emit-activated'; readonly value: P['value'] }
	| { readonly type: 'mark-active'; readonly tab: P['tab']; readonly active: boolean }
	| { readonly type: 'settle-after-render' }
	| { readonly type: 'warn-default-value-changed' }
	| { readonly type: 'watch-pointer-end' }
	| { readonly type: 'mount-presence'; readonly presence: P['presence'] }
	| { readonly type: 'unmount-presence'; readonly presence: P['presence'] }
	| { readonly type: 'await-frame'; readonly wait: BrnTabsWait<P> }
	| { readonly type: 'await-animations'; readonly wait: BrnTabsWait<P>; readonly panel: P['panel'] | null }
	| { readonly type: 'measure-indicator'; readonly tab: P['tab']; readonly list: P['list'] };

export interface BrnTabsStep<P extends BrnTabsParts> {
	readonly state: BrnTabsState<P>;
	readonly commands: readonly BrnTabsCommand<P>[];
}

export const BRN_TABS_IMPLICIT_VALUE = 0;

export const BRN_TABS_CLOSED_SLOT: BrnTabsSlot = { mounted: false, status: 'idle', since: 0 };
export const BRN_TABS_OPEN_SLOT: BrnTabsSlot = { mounted: true, status: 'idle', since: 0 };

export function brnInitialTabsState<P extends BrnTabsParts>(implicit: P['value']): BrnTabsState<P> {
	return {
		kind: 'unbound',
		value: implicit,
		control: 'uncontrolled',
		initialDefault: implicit,
		notifiesInitial: true,
		honorsDisabledDefault: false,
		orientation: 'horizontal',
		activationMode: 'automatic',
		activateOnFocus: null,
		list: null,
		direction: 'none',
		basis: { kind: 'settled' },
		tabs: [],
		hadTabs: false,
		settled: true,
		panels: [],
		presences: [],
		press: { kind: 'none' },
		indicators: 0,
		box: null,
		asks: 0,
		change: 0,
	};
}
