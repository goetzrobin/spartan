import { DOCUMENT } from '@angular/common';
import { NgZone, type Signal, inject } from '@angular/core';
import { BrnHoverGlue } from './brn-popover-hover';
import type { BrnHoverParts } from './brn-popover-hover-host';
import { brnPopoverActiveTrigger } from './model/brn-popover-derived';
import type { BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';
import { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';

export function injectBrnPopoverHoverGlue(
	parts: BrnHoverParts,
	state: Signal<BrnPopoverState>,
	send: (event: BrnPopoverEvent) => void,
): BrnHoverGlue {
	const tree = inject(BrnOverlayTree);
	return new BrnHoverGlue({
		document: inject(DOCUMENT),
		zone: inject(NgZone),
		content: () => parts.hoverArea(),
		triggerElement: (trigger) => parts.triggerElement(trigger),
		activeTrigger: () => brnPopoverActiveTrigger(state()),
		closeDelayOf: (trigger) => parts.closeDelayOf(trigger),
		triggerAt: (node) => parts.triggerAt(node),
		send,
		holds: (node) => {
			const content = parts.hoverArea();
			return content !== null && tree.within(content, node);
		},
	});
}
