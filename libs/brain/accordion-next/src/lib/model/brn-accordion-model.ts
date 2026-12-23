import type {
	BrnCollapsibleChangeReason,
	BrnCollapsibleCommand,
	BrnCollapsibleContext,
	BrnCollapsibleEvent,
	BrnCollapsibleMounted,
	BrnCollapsibleState,
	BrnCollapsibleStep,
} from '@spartan-ng/brain/collapsible-next';
import type { BrnMs, BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';

export interface BrnAccordionRefs {
	readonly item: unknown;
	readonly trigger: unknown;
	readonly panel: unknown;
	readonly presence: unknown;
	readonly lazy: unknown;
	readonly source: unknown;
}

export type BrnAccordionValue = readonly unknown[];
export type BrnAccordionChangeReason = BrnCollapsibleChangeReason;
export type BrnAccordionKey =
	'ArrowDown' | 'ArrowUp' | 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End' | 'PageUp' | 'PageDown';

export type BrnAccordionPanelState<R extends BrnAccordionRefs> = BrnCollapsibleState<
	R['panel'],
	R['presence'],
	R['source']
>;
export type BrnAccordionPanelStep<R extends BrnAccordionRefs> = BrnCollapsibleStep<
	R['panel'],
	R['presence'],
	R['source']
>;
export type BrnAccordionInnerEvent<R extends BrnAccordionRefs> = BrnCollapsibleEvent<
	R['panel'],
	R['presence'],
	R['source']
>;
export type BrnAccordionInnerCommand<R extends BrnAccordionRefs> = BrnCollapsibleCommand<
	R['panel'],
	R['presence'],
	R['source']
>;

export type BrnAccordionOwnedPanelEventType =
	| 'initialized'
	| 'expanded-input-changed'
	| 'destroyed'
	| 'panel-attached'
	| 'panel-input-changed'
	| 'panel-detached'
	| 'presence-attached'
	| 'presence-input-changed'
	| 'presence-detached';

export type BrnAccordionPanelEvent<R extends BrnAccordionRefs> = Exclude<
	BrnAccordionInnerEvent<R>,
	{ readonly type: BrnAccordionOwnedPanelEventType }
>;

export interface BrnAccordionPanels<R extends BrnAccordionRefs> {
	readonly initial: BrnAccordionPanelState<R>;
	update(
		state: BrnAccordionPanelState<R>,
		event: BrnAccordionInnerEvent<R>,
		context: BrnCollapsibleContext,
	): BrnAccordionPanelStep<R>;
}

export type BrnAccordionTriggerSlot<R extends BrnAccordionRefs> =
	| { readonly kind: 'unregistered' }
	| {
			readonly kind: 'attached';
			readonly trigger: R['trigger'];
			readonly id: string | null;
			readonly disabled: boolean;
	  }
	| { readonly kind: 'detached' };

export interface BrnAccordionLazy<R extends BrnAccordionRefs> {
	readonly lazy: R['lazy'];
	readonly rendered: BrnCollapsibleMounted;
}

export interface BrnAccordionEntry<R extends BrnAccordionRefs> {
	readonly item: R['item'];
	readonly value: unknown;
	readonly disabled: boolean;
	readonly trigger: BrnAccordionTriggerSlot<R>;
	readonly hiddenUntilFound: boolean | null;
	readonly keepMounted: boolean | null;
	readonly lazies: readonly BrnAccordionLazy<R>[];
	readonly panel: BrnAccordionPanelState<R>;
}

export interface BrnAccordionItemChange<R extends BrnAccordionRefs> {
	readonly item: R['item'];
	readonly expanded: boolean;
}

export interface BrnAccordionProposal<R extends BrnAccordionRefs> {
	readonly id: number;
	readonly value: BrnAccordionValue;
	readonly reason: BrnAccordionChangeReason;
	readonly source: R['source'];
	readonly changes: readonly BrnAccordionItemChange<R>[];
}

export interface BrnAccordionShared<R extends BrnAccordionRefs> {
	readonly value: BrnAccordionValue;
	readonly hiddenUntilFound: boolean;
	readonly keepMounted: boolean | null;
	readonly entries: readonly BrnAccordionEntry<R>[];
	readonly announced: number;
}

export type BrnAccordionLive<R extends BrnAccordionRefs> =
	| ({ readonly kind: 'settled' } & BrnAccordionShared<R>)
	| ({ readonly kind: 'proposing'; readonly proposal: BrnAccordionProposal<R> } & BrnAccordionShared<R>);

export type BrnAccordionState<R extends BrnAccordionRefs> = BrnAccordionLive<R> | { readonly kind: 'destroyed' };

export interface BrnAccordionContext {
	readonly multiple: boolean;
	readonly collapsible: boolean;
	readonly disabled: boolean;
	readonly controlled: boolean;
	readonly revealDecisionDelay: BrnMs;
	readonly arrowKeyNavigation: boolean;
	readonly orientation: BrnOrientation;
}

export type BrnAccordionEvent<R extends BrnAccordionRefs> =
	| {
			readonly type: 'initialized';
			readonly value: BrnAccordionValue;
			readonly hiddenUntilFound: boolean;
			readonly keepMounted: boolean | null;
	  }
	| { readonly type: 'value-input-changed'; readonly value: BrnAccordionValue | undefined }
	| {
			readonly type: 'defaults-input-changed';
			readonly hiddenUntilFound: boolean;
			readonly keepMounted: boolean | null;
	  }
	| {
			readonly type: 'item-attached';
			readonly item: R['item'];
			readonly value: unknown;
			readonly disabled: boolean;
	  }
	| {
			readonly type: 'item-input-changed';
			readonly item: R['item'];
			readonly value: unknown;
			readonly disabled: boolean;
	  }
	| { readonly type: 'item-detached'; readonly item: R['item'] }
	| { readonly type: 'items-ordered'; readonly items: readonly R['item'][] }
	| {
			readonly type: 'trigger-attached';
			readonly item: R['item'];
			readonly trigger: R['trigger'];
			readonly id: string | null;
			readonly disabled: boolean;
	  }
	| {
			readonly type: 'trigger-input-changed';
			readonly item: R['item'];
			readonly trigger: R['trigger'];
			readonly id: string | null;
			readonly disabled: boolean;
	  }
	| { readonly type: 'trigger-detached'; readonly item: R['item']; readonly trigger: R['trigger'] }
	| {
			readonly type: 'trigger-key-pressed';
			readonly item: R['item'];
			readonly trigger: R['trigger'];
			readonly key: BrnAccordionKey;
			readonly modified: boolean;
			readonly cancelled: boolean;
			readonly direction: BrnTextDirection;
			readonly source: R['source'];
	  }
	| {
			readonly type: 'panel-attached';
			readonly item: R['item'];
			readonly panel: R['panel'];
			readonly id: string | null;
			readonly hiddenUntilFound: boolean | null;
	  }
	| {
			readonly type: 'panel-input-changed';
			readonly item: R['item'];
			readonly panel: R['panel'];
			readonly id: string | null;
			readonly hiddenUntilFound: boolean | null;
	  }
	| { readonly type: 'panel-detached'; readonly item: R['item']; readonly panel: R['panel'] }
	| {
			readonly type: 'presence-attached';
			readonly item: R['item'];
			readonly presence: R['presence'];
			readonly keepMounted: boolean | null;
	  }
	| {
			readonly type: 'presence-input-changed';
			readonly item: R['item'];
			readonly presence: R['presence'];
			readonly keepMounted: boolean | null;
	  }
	| { readonly type: 'presence-detached'; readonly item: R['item']; readonly presence: R['presence'] }
	| { readonly type: 'lazy-attached'; readonly item: R['item']; readonly lazy: R['lazy'] }
	| { readonly type: 'lazy-detached'; readonly item: R['item']; readonly lazy: R['lazy'] }
	| { readonly type: 'lazy-due'; readonly item: R['item']; readonly lazy: R['lazy'] }
	| { readonly type: 'panel-event'; readonly item: R['item']; readonly event: BrnAccordionPanelEvent<R> }
	| {
			readonly type: 'item-open-requested';
			readonly item: R['item'];
			readonly open: boolean;
			readonly source: R['source'];
	  }
	| { readonly type: 'all-open-requested'; readonly open: boolean; readonly source: R['source'] }
	| { readonly type: 'value-change-cancelled'; readonly proposal: number }
	| { readonly type: 'value-change-announced'; readonly proposal: number }
	| { readonly type: 'destroyed' };

export type BrnAccordionOutsideEvent = never;

export type BrnAccordionCommand<R extends BrnAccordionRefs> =
	| { readonly type: 'panel-command'; readonly item: R['item']; readonly command: BrnAccordionInnerCommand<R> }
	| { readonly type: 'queue-lazy'; readonly item: R['item']; readonly lazy: R['lazy'] }
	| { readonly type: 'render-lazy'; readonly lazy: R['lazy'] }
	| {
			readonly type: 'announce-value-change';
			readonly proposal: number;
			readonly value: BrnAccordionValue;
			readonly reason: BrnAccordionChangeReason;
			readonly source: R['source'];
	  }
	| { readonly type: 'emit-value-change'; readonly value: BrnAccordionValue }
	| { readonly type: 'prevent-key-default'; readonly source: R['source'] }
	| { readonly type: 'focus-trigger'; readonly trigger: R['trigger'] }
	| { readonly type: 'warn-root-kept-mounted' }
	| { readonly type: 'warn-open-all-single' };

export interface BrnAccordionStep<R extends BrnAccordionRefs> {
	readonly state: BrnAccordionState<R>;
	readonly commands: readonly BrnAccordionCommand<R>[];
}

export function brnInitialAccordionState<R extends BrnAccordionRefs>(): BrnAccordionState<R> {
	return { kind: 'settled', value: [], hiddenUntilFound: false, keepMounted: null, entries: [], announced: 0 };
}
