import type { BrnMs, BrnPx, BrnTransitionPhase, BrnViewCreation } from '@spartan-ng/brain/core';

export type BrnCollapsibleMotion = 'transition' | 'animation' | 'none';
export type BrnCollapsibleKnownMotion = BrnCollapsibleMotion | 'unknown';
export type BrnCollapsibleChangeReason = 'trigger-press' | 'none';
export type BrnCollapsibleStatus = BrnTransitionPhase | 'idle' | 'unmounted';
export type BrnCollapsibleMountAnimation = 'suppressed' | 'allowed';
export type BrnCollapsibleMeasurePurpose = 'opening' | 'revealing' | 'closing';
export type BrnCollapsibleStartingStyle = 'dropped' | 'kept';
export type BrnCollapsibleProposalOrigin = 'press' | 'match';

export interface BrnCollapsibleSize {
	readonly width: BrnPx;
	readonly height: BrnPx;
}

export type BrnCollapsibleExtent =
	{ readonly kind: 'auto' } | { readonly kind: 'measured'; readonly size: BrnCollapsibleSize };

export type BrnCollapsibleNatural =
	{ readonly kind: 'unmeasured' } | { readonly kind: 'measured'; readonly size: BrnCollapsibleSize };

export interface BrnCollapsibleInlineStyle {
	readonly property: string;
	readonly value: string;
	readonly priority: string;
}

export interface BrnCollapsibleMeasurement {
	readonly motion: BrnCollapsibleMotion;
	readonly size: BrnCollapsibleSize;
	readonly held: readonly BrnCollapsibleInlineStyle[];
	readonly override: BrnCollapsibleInlineStyle | null;
}

export type BrnCollapsibleReveal =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'deciding';
			readonly skipsMotion: boolean;
			readonly startingStyle: BrnCollapsibleStartingStyle;
	  }
	| { readonly kind: 'reverting'; readonly startingStyle: BrnCollapsibleStartingStyle };

export interface BrnCollapsiblePanelEntry<Panel> {
	readonly panel: Panel;
	readonly id: string | null;
	readonly hiddenUntilFound: boolean;
}

export type BrnCollapsiblePanelSlot<Panel> =
	| { readonly kind: 'unregistered' }
	| {
			readonly kind: 'attached';
			readonly panel: Panel;
			readonly id: string | null;
			readonly hiddenUntilFound: boolean;
			readonly others: readonly BrnCollapsiblePanelEntry<Panel>[];
	  }
	| { readonly kind: 'detached' };

export type BrnCollapsibleView = BrnViewCreation | 'removing';

export type BrnCollapsiblePresenceSlot<Presence> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'attached';
			readonly presence: Presence;
			readonly keepMounted: boolean;
			readonly view: BrnCollapsibleView;
	  };

export type BrnCollapsibleProposal<Source> =
	| { readonly kind: 'none' }
	| {
			readonly kind: 'pending';
			readonly id: number;
			readonly expanded: boolean;
			readonly reason: BrnCollapsibleChangeReason;
			readonly origin: BrnCollapsibleProposalOrigin;
			readonly source: Source;
	  };

export interface BrnCollapsibleShared<Panel, Presence, Source> {
	readonly change: number;
	readonly announced: number;
	readonly proposal: BrnCollapsibleProposal<Source>;
	readonly panel: BrnCollapsiblePanelSlot<Panel>;
	readonly presence: BrnCollapsiblePresenceSlot<Presence>;
	readonly natural: BrnCollapsibleNatural;
}

export type BrnCollapsibleEndingStep = 'painting' | 'animating';

export type BrnCollapsiblePhase =
	| { readonly kind: 'closed'; readonly motion: BrnCollapsibleKnownMotion; readonly reveal: BrnCollapsibleReveal }
	| { readonly kind: 'opening'; readonly instant: boolean }
	| {
			readonly kind: 'entering';
			readonly extent: BrnCollapsibleExtent;
			readonly held: readonly BrnCollapsibleInlineStyle[];
	  }
	| {
			readonly kind: 'settling';
			readonly extent: BrnCollapsibleExtent;
			readonly held: readonly BrnCollapsibleInlineStyle[];
	  }
	| {
			readonly kind: 'open';
			readonly mountAnimation: BrnCollapsibleMountAnimation;
			readonly held: readonly BrnCollapsibleInlineStyle[];
	  }
	| { readonly kind: 'closing'; readonly extent: BrnCollapsibleExtent; readonly starting: boolean }
	| {
			readonly kind: 'leaving';
			readonly extent: BrnCollapsibleExtent;
			readonly motion: BrnCollapsibleKnownMotion;
			readonly starting: boolean;
	  }
	| {
			readonly kind: 'ending';
			readonly extent: BrnCollapsibleExtent;
			readonly motion: BrnCollapsibleKnownMotion;
			readonly step: BrnCollapsibleEndingStep;
	  };

export type BrnCollapsibleLive<Panel, Presence, Source> = BrnCollapsiblePhase &
	BrnCollapsibleShared<Panel, Presence, Source>;

export type BrnCollapsibleState<Panel, Presence, Source> =
	BrnCollapsibleLive<Panel, Presence, Source> | { readonly kind: 'destroyed' };

export interface BrnCollapsibleContext {
	readonly disabled: boolean;
	readonly controlled: boolean;
	readonly revealDecisionDelay: BrnMs;
}

export type BrnCollapsibleFrameWait = 'opening-frame' | 'closing-frame' | 'ending-frame' | 'reveal-revert';
export type BrnCollapsibleAnimationsWait = 'entered' | 'exited';
export type BrnCollapsibleDelayWait = 'reveal-decision';

export interface BrnCollapsibleWait<Kind> {
	readonly kind: Kind;
	readonly change: number;
}

export type BrnCollapsibleAnyWait = BrnCollapsibleWait<
	BrnCollapsibleFrameWait | BrnCollapsibleAnimationsWait | BrnCollapsibleDelayWait
>;

export type BrnCollapsibleEvent<Panel, Presence, Source> =
	| { readonly type: 'initialized'; readonly expanded: boolean }
	| { readonly type: 'expanded-input-changed'; readonly expanded: boolean | undefined }
	| { readonly type: 'trigger-pressed'; readonly source: Source; readonly triggerDisabled: boolean }
	| { readonly type: 'trigger-toggle'; readonly source: Source; readonly triggerDisabled: boolean }
	| { readonly type: 'program-toggle'; readonly source: Source }
	| { readonly type: 'match-found'; readonly panel: Panel; readonly source: Source }
	| { readonly type: 'change-cancelled'; readonly proposal: number }
	| { readonly type: 'change-announced'; readonly proposal: number }
	| {
			readonly type: 'panel-attached';
			readonly panel: Panel;
			readonly id: string | null;
			readonly hiddenUntilFound: boolean;
	  }
	| {
			readonly type: 'panel-input-changed';
			readonly panel: Panel;
			readonly id: string | null;
			readonly hiddenUntilFound: boolean;
	  }
	| { readonly type: 'panel-detached'; readonly panel: Panel }
	| { readonly type: 'animation-suppressed'; readonly panel: Panel; readonly restore: BrnCollapsibleInlineStyle }
	| { readonly type: 'presence-attached'; readonly presence: Presence; readonly keepMounted: boolean }
	| { readonly type: 'presence-input-changed'; readonly presence: Presence; readonly keepMounted: boolean }
	| { readonly type: 'presence-detached'; readonly presence: Presence }
	| { readonly type: 'mount-due'; readonly presence: Presence }
	| { readonly type: 'unmount-due'; readonly presence: Presence }
	| {
			readonly type: 'panel-measured';
			readonly panel: Panel;
			readonly change: number;
			readonly measurement: BrnCollapsibleMeasurement;
	  }
	| { readonly type: 'panel-missing'; readonly change: number }
	| { readonly type: 'wait-ended'; readonly wait: BrnCollapsibleAnyWait }
	| { readonly type: 'wait-interrupted'; readonly wait: BrnCollapsibleWait<BrnCollapsibleAnimationsWait> }
	| { readonly type: 'content-changed'; readonly panel: Panel }
	| { readonly type: 'natural-measured'; readonly panel: Panel; readonly size: BrnCollapsibleSize }
	| { readonly type: 'natural-unavailable'; readonly panel: Panel }
	| { readonly type: 'destroyed' };

export type BrnCollapsibleOutsideEvent = never;

export type BrnCollapsibleCommand<Panel, Presence, Source> =
	| {
			readonly type: 'announce-change';
			readonly proposal: number;
			readonly expanded: boolean;
			readonly reason: BrnCollapsibleChangeReason;
			readonly source: Source;
	  }
	| {
			readonly type: 'emit-change';
			readonly expanded: boolean;
			readonly reason: BrnCollapsibleChangeReason;
			readonly source: Source;
	  }
	| { readonly type: 'queue-mount'; readonly presence: Presence }
	| { readonly type: 'queue-unmount'; readonly presence: Presence }
	| { readonly type: 'mount-panel'; readonly presence: Presence }
	| { readonly type: 'unmount-panel'; readonly presence: Presence }
	| { readonly type: 'measure-panel'; readonly change: number; readonly purpose: BrnCollapsibleMeasurePurpose }
	| { readonly type: 'measure-natural'; readonly panel: Panel }
	| { readonly type: 'restore-styles'; readonly panel: Panel; readonly styles: readonly BrnCollapsibleInlineStyle[] }
	| { readonly type: 'reveal-panel'; readonly panel: Panel }
	| { readonly type: 'suppress-animation'; readonly panel: Panel }
	| { readonly type: 'rehide-panel'; readonly panel: Panel; readonly startingStyle: boolean }
	| { readonly type: 'await-frame'; readonly wait: BrnCollapsibleWait<BrnCollapsibleFrameWait> }
	| {
			readonly type: 'await-delay';
			readonly wait: BrnCollapsibleWait<BrnCollapsibleDelayWait>;
			readonly delay: BrnMs;
	  }
	| { readonly type: 'await-animations'; readonly wait: BrnCollapsibleWait<BrnCollapsibleAnimationsWait> }
	| { readonly type: 'warn-kept-mounted' }
	| { readonly type: 'report-second-panel'; readonly attached: Panel; readonly rejected: Panel };

export interface BrnCollapsibleStep<Panel, Presence, Source> {
	readonly state: BrnCollapsibleState<Panel, Presence, Source>;
	readonly commands: readonly BrnCollapsibleCommand<Panel, Presence, Source>[];
}

export const BRN_COLLAPSIBLE_AUTO: BrnCollapsibleExtent = { kind: 'auto' };

export function brnInitialCollapsibleState<Panel, Presence, Source>(): BrnCollapsibleState<Panel, Presence, Source> {
	return {
		kind: 'closed',
		motion: 'unknown',
		reveal: { kind: 'none' },
		change: 0,
		announced: 0,
		proposal: { kind: 'none' },
		panel: { kind: 'unregistered' },
		presence: { kind: 'none' },
		natural: { kind: 'unmeasured' },
	};
}
