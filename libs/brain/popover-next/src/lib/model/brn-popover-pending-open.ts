import type { BrnHoverVia, BrnTriggerId } from './brn-popover-model';

export interface BrnPendingOpen {
	trigger: BrnTriggerId;
	via: BrnHoverVia;
	warm: boolean;
}
