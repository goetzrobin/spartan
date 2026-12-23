import type { BrnHoverEndReason, BrnHoverSource, BrnLeavingReturn } from './brn-popover-model';
import type { BrnPinMemory } from './brn-popover-pin-memory';

export type BrnPinReturn = Exclude<BrnLeavingReturn, 'following' | 'nested'>;

export type BrnPressPinReturn = Exclude<BrnPinReturn, 'pinned-by-program'>;

export type BrnLeavingMode =
	| { kind: 'hovering'; phase: 'leaving'; returnsTo: 'following'; endReason: BrnHoverEndReason }
	| { kind: 'hovering'; phase: 'leaving'; returnsTo: 'nested'; endReason: 'trigger-hover' }
	| ({
			kind: 'hovering';
			phase: 'leaving';
			returnsTo: 'pinned-by-program';
			endReason: BrnHoverEndReason;
	  } & BrnPinMemory)
	| ({ kind: 'hovering'; phase: 'leaving'; returnsTo: BrnPressPinReturn; endReason: 'sibling-open' } & BrnPinMemory);

export type BrnNestedId = string;

export type BrnAwayUntil = { kind: 'nested-closed'; nested: readonly BrnNestedId[] } | { kind: 'pointer-moved' };

export type BrnAwayMode =
	| { kind: 'hovering'; phase: 'away'; until: BrnAwayUntil; returnsTo: 'following' }
	| ({ kind: 'hovering'; phase: 'away'; until: BrnAwayUntil; returnsTo: 'pinned-by-program' } & BrnPinMemory);

export type BrnNestedHover = 'waited-for' | 'not-waited-for';

export type BrnNestedClosedBy = 'pointer' | 'other';

export interface BrnNestedClosed {
	nested: BrnNestedId;
	by: BrnNestedClosedBy;
}

export type BrnNestedOrigin = BrnHoverSource | { kind: 'page' };
