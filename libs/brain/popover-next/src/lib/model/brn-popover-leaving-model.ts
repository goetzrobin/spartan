import type { BrnHoverEndReason, BrnLeavingReturn } from './brn-popover-model';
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
