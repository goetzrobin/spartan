import type { BrnPx } from '@spartan-ng/brain/core';
import {
	BRN_TABS_PAGING_VIEW_FRACTION,
	type BrnTabsPagingLabel,
	type BrnTabsPagingMetrics,
	type BrnTabsPagingShared,
	type BrnTabsScrollDirection,
} from './brn-tabs-paging-model';
import { brnTabsPixels } from './brn-tabs-pixels';

function clamped(position: BrnPx, max: BrnPx): BrnPx {
	return brnTabsPixels(Math.max(0, Math.min(max, position)));
}

export function brnTabsPagingMeasured(
	shared: BrnTabsPagingShared,
	metrics: BrnTabsPagingMetrics | null,
): BrnTabsPagingShared {
	if (metrics === null) return shared;
	switch (shared.mode) {
		case 'disabled': {
			return { ...shared, direction: metrics.direction };
		}
		case 'fitting':
		case 'paginated': {
			const paginated = metrics.content > metrics.host;
			const max = clamped(brnTabsPixels(metrics.content - metrics.view), metrics.content);
			return {
				...shared,
				mode: paginated ? 'paginated' : 'fitting',
				max,
				direction: metrics.direction,
				distance: paginated ? clamped(shared.distance, max) : clamped(brnTabsPixels(0), max),
			};
		}
	}
}

export function brnTabsPagingScrolled(
	shared: BrnTabsPagingShared,
	position: BrnPx,
	metrics: BrnTabsPagingMetrics | null,
): BrnTabsPagingShared {
	if (metrics === null) return shared;
	switch (shared.mode) {
		case 'disabled': {
			return shared;
		}
		case 'fitting':
		case 'paginated': {
			const next = brnTabsPagingMeasured(shared, metrics);
			if (next.mode !== 'paginated') return next;
			return { ...next, distance: clamped(position, next.max) };
		}
	}
}

export function brnTabsPagingPaged(
	shared: BrnTabsPagingShared,
	toward: BrnTabsScrollDirection,
	metrics: BrnTabsPagingMetrics | null,
): BrnTabsPagingShared {
	if (metrics === null) return shared;
	const amount = ((toward === 'before' ? -1 : 1) * metrics.view) / BRN_TABS_PAGING_VIEW_FRACTION;
	return brnTabsPagingScrolled(shared, brnTabsPixels(shared.distance + amount), metrics);
}

export function brnTabsPagingRevealed(
	shared: BrnTabsPagingShared,
	label: BrnTabsPagingLabel | null,
	metrics: BrnTabsPagingMetrics | null,
): BrnTabsPagingShared {
	if (label === null || metrics === null) return shared;
	switch (shared.mode) {
		case 'disabled': {
			return shared;
		}
		case 'fitting':
		case 'paginated': {
			const next = brnTabsPagingMeasured(shared, metrics);
			if (next.mode !== 'paginated') return next;
			const visibleBefore = next.distance;
			const visibleAfter = next.distance + metrics.view;
			if (label.before < visibleBefore) return { ...next, distance: clamped(label.before, next.max) };
			if (label.after > visibleAfter) {
				const shift = Math.min(label.after - visibleAfter, label.before - visibleBefore);
				return { ...next, distance: clamped(brnTabsPixels(next.distance + shift), next.max) };
			}
			return next;
		}
	}
}
