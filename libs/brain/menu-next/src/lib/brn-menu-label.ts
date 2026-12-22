import { HostAttributeToken, type Signal, computed, inject } from '@angular/core';
import { BrnPopover } from '@spartan-ng/brain/popover-next';

export function injectBrnMenuLabelledBy(): Signal<string | null> {
	const popover = inject(BrnPopover);
	const ownLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
	const ownLabelledBy = inject(new HostAttributeToken('aria-labelledby'), { optional: true });
	return computed(() => {
		if (ownLabelledBy !== null) return ownLabelledBy;
		if (ownLabel !== null) return null;
		const state = popover.api.state();
		return state.kind === 'open' ? state.owner.trigger : null;
	});
}
