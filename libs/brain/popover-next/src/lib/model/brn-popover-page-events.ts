import { requestClose } from './brn-popover-close-request';
import { brnClosesOnScroll } from './brn-popover-derived';
import { brnEnterPending } from './brn-popover-entering';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState, BrnPopoverStep } from './brn-popover-model';
import { unchanged } from './brn-popover-steps';

type OpenState = Extract<BrnPopoverState, { kind: 'open' }>;
type PageEvent = Extract<BrnPopoverEvent, { type: 'scroll' | 'window-resize' | 'trigger-focus' }>;

export function brnPageEventWhileOpen(state: OpenState, event: PageEvent, context: BrnPopoverContext): BrnPopoverStep {
	switch (event.type) {
		case 'scroll': {
			if (!brnClosesOnScroll(context.scrollBehavior)) return unchanged(state);
			return requestClose(state, 'scroll', null, context);
		}
		case 'window-resize': {
			return requestClose(state, 'window-resize', 'final', context);
		}
		case 'trigger-focus': {
			switch (context.triggerFocus) {
				case 'ignored': {
					return unchanged(state);
				}
				case 'closes': {
					if (brnEnterPending(state.entering)) return unchanged(state);
					return requestClose(state, 'none', 'final', context);
				}
			}
		}
	}
}
