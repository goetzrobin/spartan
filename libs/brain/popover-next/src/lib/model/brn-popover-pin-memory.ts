import type { BrnExitTracking, BrnInputSource } from './brn-popover-model';

/** What a pin keeps while it leaves for a sibling: its exit tracking and the input its scroll lock was taken with. */
export interface BrnPinMemory {
	exit: BrnExitTracking;
	source: BrnInputSource | null;
}
