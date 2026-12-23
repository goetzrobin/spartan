import { type Signal, inject } from '@angular/core';
import type { BrnPopoverNesting } from './brn-popover-nesting';
import type { BrnPopoverRunnerHost } from './brn-popover-runner-host';
import { brnNestedClosedBy, brnOuterWaits, brnWaitsFor } from './model/brn-popover-away';
import type { BrnNestedHover, BrnNestedId } from './model/brn-popover-leaving-model';
import type { BrnPopoverContext, BrnPopoverEvent, BrnPopoverState } from './model/brn-popover-model';
import type { BrnOverlayNesting } from './overlay-tree/brn-overlay-registration';
import { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';

interface BrnNestingHost {
	readonly nesting: BrnPopoverNesting;
	readonly behavior: { nestedHover(): BrnNestedHover };
	readonly parts: { hoverArea(): HTMLElement | null };
}

interface BrnPopoverOverlayNesting extends BrnOverlayNesting {
	context(): Pick<BrnPopoverContext, 'hasChildren' | 'nestedOpen'>;
}

export function injectBrnOverlayNesting(
	popover: BrnNestingHost,
	state: Signal<BrnPopoverState>,
	id: BrnNestedId,
	defer: (event: BrnPopoverEvent) => void,
): BrnPopoverOverlayNesting {
	const tree = inject(BrnOverlayTree);
	const area = () => popover.parts.hoverArea();
	const nestedOpen = (): readonly BrnNestedId[] => {
		const popup = area();
		return popup === null ? [] : tree.heldWithin(popup);
	};
	return {
		id,
		area,
		outerWaits: () =>
			brnOuterWaits(state(), { child: popover.nesting.parent !== null, hover: popover.behavior.nestedHover() }),
		waitsFor: (nested) => brnWaitsFor(state(), nested),
		closedBy: () => brnNestedClosedBy(state()),
		onNestedClosed: (nested, by) => {
			defer({ type: 'nested-closed', nested, by });
		},
		context: () => ({ hasChildren: popover.nesting.hasChildren(), nestedOpen: nestedOpen() }),
	};
}

export function brnPlaces(positioning: {
	start(): void;
	stop(): void;
}): Pick<BrnPopoverRunnerHost, 'startPositioning' | 'stopPositioning'> {
	return {
		startPositioning: () => {
			positioning.start();
		},
		stopPositioning: () => {
			positioning.stop();
		},
	};
}
