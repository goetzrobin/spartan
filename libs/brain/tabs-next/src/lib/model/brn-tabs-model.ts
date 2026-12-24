import type {
	BrnActivationDirection,
	BrnOrientation,
	BrnPx,
	BrnRemovableView,
	BrnTransitionPhase,
	BrnViewCreation,
} from '@spartan-ng/brain/core';

export type BrnTabsOrientation = BrnOrientation;
export type BrnTabsActivationDirection = BrnActivationDirection | 'none';
export type BrnTabsControl = 'controlled' | 'uncontrolled';
export type BrnTabsChangeReason = 'none' | 'initial' | 'disabled' | 'missing';
export type BrnTabsPanelStatus = BrnTransitionPhase | 'idle';
export type BrnTabsSlotPolicy = 'while-selected' | 'always';
export type BrnTabsMountPolicy = BrnTabsSlotPolicy | 'once-selected';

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

export type BrnTabsSlot =
	| { readonly kind: 'closed' }
	| { readonly kind: 'starting'; readonly since: number; readonly painted: boolean }
	| { readonly kind: 'open' }
	| { readonly kind: 'ending'; readonly since: number };

export type BrnTabsPanelLink<P extends BrnTabsParts> =
	| { readonly kind: 'own'; readonly slot: BrnTabsSlot }
	| { readonly kind: 'presence'; readonly presence: P['presence'] };

export type BrnTabsPanelValue<P extends BrnTabsParts> =
	{ readonly kind: 'own'; readonly value: P['value'] } | { readonly kind: 'inherited' };

export interface BrnTabsPanelEntry<P extends BrnTabsParts> {
	readonly panel: P['panel'];
	readonly value: P['value'];
	readonly id: string;
	readonly link: BrnTabsPanelLink<P>;
}

export type BrnTabsPresenceEntry<P extends BrnTabsParts> =
	| {
			readonly policy: 'once-selected';
			readonly presence: P['presence'];
			readonly panel: P['panel'];
			readonly view: BrnViewCreation;
	  }
	| {
			readonly policy: 'while-selected';
			readonly presence: P['presence'];
			readonly value: P['value'];
			readonly slot: BrnTabsSlot;
			readonly view: BrnRemovableView;
	  }
	| {
			readonly policy: 'always';
			readonly presence: P['presence'];
			readonly value: P['value'];
			readonly slot: BrnTabsSlot;
			readonly view: BrnRemovableView;
	  };

export type BrnTabsSlotPresenceEntry<P extends BrnTabsParts> = Exclude<
	BrnTabsPresenceEntry<P>,
	{ policy: 'once-selected' }
>;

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
	| { readonly kind: 'primary-down'; readonly tab: P['tab'] }
	| { readonly kind: 'primary-released'; readonly tab: P['tab'] }
	| { readonly kind: 'secondary-down'; readonly tab: P['tab'] }
	| { readonly kind: 'activated'; readonly tab: P['tab'] };

export type BrnTabsInitial<P extends BrnTabsParts> =
	| { readonly kind: 'implicit-pending' }
	| { readonly kind: 'explicit-held'; readonly value: P['value'] | null }
	| { readonly kind: 'established' };

export interface BrnTabsShared<P extends BrnTabsParts> {
	readonly value: P['value'] | null;
	readonly control: BrnTabsControl;
	readonly initial: BrnTabsInitial<P>;
	readonly orientation: BrnTabsOrientation;
	readonly activateOnFocus: boolean;
	readonly list: P['list'] | null;
	readonly direction: BrnTabsActivationDirection;
	readonly basis: BrnTabsDirectionBasis<P>;
	readonly tabs: readonly BrnTabsTabEntry<P>[];
	readonly hadTabs: boolean;
	readonly settled: boolean;
	readonly panels: readonly BrnTabsPanelEntry<P>[];
	readonly presences: readonly BrnTabsPresenceEntry<P>[];
	readonly press: BrnTabsPress<P>;
	readonly presses: number;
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
	| { readonly type: 'reveal-tab'; readonly tab: P['tab']; readonly list: P['list'] }
	| { readonly type: 'announce-key-activation'; readonly list: P['list']; readonly index: number }
	| { readonly type: 'settle-after-render' }
	| { readonly type: 'warn-default-value-changed' }
	| { readonly type: 'watch-pointer-end'; readonly press: number }
	| { readonly type: 'queue-mount'; readonly presence: P['presence'] }
	| { readonly type: 'queue-unmount'; readonly presence: P['presence'] }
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

export const BRN_TABS_CLOSED_SLOT: BrnTabsSlot = { kind: 'closed' };
export const BRN_TABS_OPEN_SLOT: BrnTabsSlot = { kind: 'open' };

export function brnInitialTabsState<P extends BrnTabsParts>(implicit: P['value']): BrnTabsState<P> {
	return {
		kind: 'unbound',
		value: implicit,
		control: 'uncontrolled',
		initial: { kind: 'implicit-pending' },
		orientation: 'horizontal',
		activateOnFocus: false,
		list: null,
		direction: 'none',
		basis: { kind: 'settled' },
		tabs: [],
		hadTabs: false,
		settled: true,
		panels: [],
		presences: [],
		press: { kind: 'none' },
		presses: 0,
		indicators: 0,
		box: null,
		asks: 0,
		change: 0,
	};
}
