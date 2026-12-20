import type { BrnPx } from '@spartan-ng/brain/core';
import { brnPx } from '@spartan-ng/brain/core/pure';

export interface BrnSelectBox {
	readonly left: BrnPx;
	readonly top: BrnPx;
	readonly width: BrnPx;
	readonly height: BrnPx;
}

export interface BrnSelectAlignmentMeasure {
	readonly trigger: BrnSelectBox;
	readonly positioner: BrnSelectBox;
	readonly value: BrnSelectBox | null;
	readonly text: BrnSelectBox | null;
	readonly scrollHeight: BrnPx;
	readonly borderBottom: BrnPx;
	readonly marginTop: BrnPx | null;
	readonly marginBottom: BrnPx | null;
	readonly minHeight: BrnPx | null;
	readonly maxPopupHeight: BrnPx | null;
	readonly viewportWidth: BrnPx;
	readonly viewportHeight: BrnPx;
	readonly rtl: boolean;
	readonly pinchZoomed: boolean;
}

export interface BrnSelectAlignmentPlan {
	readonly left: BrnPx;
	readonly height: BrnPx;
	readonly marginTop: BrnPx;
	readonly marginBottom: BrnPx;
	readonly scrollTop: BrnPx;
	readonly idealHeight: BrnPx;
	readonly viewportHeight: BrnPx;
	readonly minHeight: BrnPx;
	readonly positionerHeight: BrnPx;
	readonly scrollHeight: BrnPx;
	readonly maxPopupHeight: BrnPx | null;
	readonly originY: number | null;
	readonly collides: boolean;
}

export type BrnSelectGrowingEdge = 'top' | 'bottom';

export type BrnSelectScrollAxis = 'x' | 'y';

export type BrnSelectAlignedGrowth =
	{ readonly kind: 'fixed' } | { readonly kind: 'growing'; readonly edge: BrnSelectGrowingEdge };

export type BrnSelectAlignmentPin =
	| { readonly kind: 'top'; readonly top: BrnPx; readonly height: BrnPx }
	| { readonly kind: 'bottom'; readonly scrollTop: BrnPx };

export type BrnSelectAlignmentPlacement =
	| { readonly kind: 'refused' }
	| {
			readonly kind: 'placed';
			readonly pin: BrnSelectAlignmentPin;
			readonly growth: BrnSelectAlignedGrowth;
			readonly originY: number | null;
	  };

export type BrnSelectAlignment =
	| { readonly kind: 'anchored' }
	| { readonly kind: 'pending' }
	| { readonly kind: 'sizing'; readonly plan: BrnSelectAlignmentPlan }
	| {
			readonly kind: 'placed';
			readonly growth: BrnSelectAlignedGrowth;
			readonly overflow: readonly BrnSelectScrollAxis[];
	  }
	| { readonly kind: 'refused' };

export const BRN_SELECT_ALIGNMENT_PENDING: BrnSelectAlignment = { kind: 'pending' };
export const BRN_SELECT_ALIGNMENT_ANCHORED: BrnSelectAlignment = { kind: 'anchored' };

export function brnSelectAlignmentOwnsPlacement(alignment: BrnSelectAlignment): boolean {
	switch (alignment.kind) {
		case 'anchored':
		case 'refused': {
			return false;
		}
		case 'pending':
		case 'sizing':
		case 'placed': {
			return true;
		}
	}
}

export interface BrnSelectAlignedScroll {
	readonly scrollTop: BrnPx;
	readonly maxScrollTop: BrnPx;
	readonly positionerHeight: BrnPx;
	readonly viewportHeight: BrnPx;
	readonly marginTop: BrnPx;
	readonly marginBottom: BrnPx;
	readonly maxPopupHeight: BrnPx | null;
}

export type BrnSelectAlignedScrollTo =
	| { readonly kind: 'keep' }
	| { readonly kind: 'set'; readonly top: BrnPx }
	| { readonly kind: 'near'; readonly top: BrnPx }
	| { readonly kind: 'near-end' };

export interface BrnSelectAlignedResize {
	readonly height: BrnPx | null;
	readonly scroll: BrnSelectAlignedScrollTo;
	readonly grows: boolean;
}

const DEFAULT_MARGIN = brnPx(10);
const DEFAULT_MIN_HEIGHT = brnPx(100);
const SIDE_PADDING = brnPx(5);
const TRIGGER_COLLISION_THRESHOLD = brnPx(20);

function clamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(value, max));
}

function set(value: BrnPx | null, fallback: BrnPx): BrnPx {
	return value === null || value === 0 ? fallback : value;
}

function right(box: BrnSelectBox): number {
	return box.left + box.width;
}

function centre(box: BrnSelectBox): number {
	return box.top + box.height / 2;
}

function originOf(text: BrnSelectBox | null, positioner: BrnSelectBox): number | null {
	if (text === null) return null;
	if (positioner.height <= 0) return 50;
	return clamp(((centre(text) - positioner.top) / positioner.height) * 100, 0, 100);
}

export function brnSelectAlignmentPlan(measure: BrnSelectAlignmentMeasure): BrnSelectAlignmentPlan {
	const { trigger, positioner, value, text, rtl } = measure;
	const marginTop = set(measure.marginTop, DEFAULT_MARGIN);
	const marginBottom = set(measure.marginBottom, DEFAULT_MARGIN);
	const minHeight = set(measure.minHeight, DEFAULT_MIN_HEIGHT);
	const viewportHeight = measure.viewportHeight - marginTop - marginBottom;
	const triggerBottom = trigger.top + trigger.height;
	const beneathTrigger = viewportHeight - triggerBottom + trigger.height;
	const aligns = text !== null && value !== null;
	const inline = rtl ? right(trigger) - positioner.width : trigger.left;
	const alignedLeft = aligns ? positioner.left + (rtl ? right(value) - right(text) : value.left - text.left) : inline;
	const offsetY = aligns ? centre(text) - positioner.top - (centre(value) - trigger.top) : 0;
	const idealHeight = beneathTrigger + offsetY + marginBottom + measure.borderBottom;
	const height = Math.min(viewportHeight, idealHeight);
	return {
		left: brnPx(clamp(alignedLeft, SIDE_PADDING, measure.viewportWidth - SIDE_PADDING - positioner.width)),
		height: brnPx(height),
		marginTop,
		marginBottom,
		scrollTop: brnPx(idealHeight - height),
		idealHeight: brnPx(idealHeight),
		viewportHeight: brnPx(viewportHeight),
		minHeight,
		positionerHeight: positioner.height,
		scrollHeight: measure.scrollHeight,
		maxPopupHeight: measure.maxPopupHeight,
		originY: aligns ? originOf(text, positioner) : null,
		collides:
			measure.pinchZoomed ||
			trigger.top < TRIGGER_COLLISION_THRESHOLD ||
			triggerBottom > viewportHeight - TRIGGER_COLLISION_THRESHOLD,
	};
}

export function brnSelectAlignmentPlacement(
	plan: BrnSelectAlignmentPlan,
	maxScrollTop: BrnPx,
	tolerance: BrnPx,
): BrnSelectAlignmentPlacement {
	const { viewportHeight, positionerHeight, scrollTop } = plan;
	const top = scrollTop >= maxScrollTop - tolerance;
	const height = top ? Math.min(viewportHeight, positionerHeight) - (scrollTop - maxScrollTop) : plan.height;
	const short = Math.ceil(height) + tolerance < Math.min(plan.scrollHeight, plan.minHeight);
	if (plan.collides || short) return { kind: 'refused' };
	const maxHeight = viewportHeight - plan.marginTop - plan.marginBottom;
	const offset = positionerHeight >= maxHeight ? 0 : Math.max(0, viewportHeight - plan.idealHeight);
	const full = Math.max(plan.minHeight, height) === viewportHeight;
	const capped = plan.maxPopupHeight !== null && height >= plan.maxPopupHeight;
	const pin: BrnSelectAlignmentPin = top
		? { kind: 'top', top: brnPx(offset), height: brnPx(height) }
		: { kind: 'bottom', scrollTop };
	const pinned = !top || offset === 0;
	const growth: BrnSelectAlignedGrowth =
		full || capped || !pinned ? { kind: 'fixed' } : { kind: 'growing', edge: top ? 'top' : 'bottom' };
	return { kind: 'placed', pin, growth, originY: plan.originY };
}

export function brnSelectAlignedResize(
	edge: BrnSelectGrowingEdge,
	scroll: BrnSelectAlignedScroll,
	tolerance: BrnPx,
): BrnSelectAlignedResize {
	const { scrollTop, maxScrollTop, positionerHeight } = scroll;
	const viewport = scroll.viewportHeight - scroll.marginTop - scroll.marginBottom;
	const available = scroll.maxPopupHeight === null ? viewport : Math.min(viewport, scroll.maxPopupHeight);
	const top = edge === 'top';
	const diff = top ? maxScrollTop - scrollTop : scrollTop;
	if (diff <= tolerance) {
		const delta = clamp(diff, 0, available - positionerHeight);
		return {
			height: delta > 0 ? brnPx(positionerHeight + delta) : null,
			scroll: { kind: 'set', top: top ? maxScrollTop : brnPx(0) },
			grows: available - (positionerHeight + delta) > tolerance,
		};
	}
	const next = Math.min(positionerHeight + diff, available);
	const height = Math.ceil(next);
	const grows = height < available - tolerance;
	const sized = height === 0 ? null : brnPx(height);
	if (available - next > tolerance) {
		return { height: sized, scroll: top ? { kind: 'near-end' } : { kind: 'near', top: brnPx(0) }, grows };
	}
	if (!top && scrollTop < maxScrollTop) {
		const overshoot = positionerHeight + diff - available;
		return { height: sized, scroll: { kind: 'near', top: brnPx(scrollTop - (diff - overshoot)) }, grows };
	}
	return { height: sized, scroll: { kind: 'keep' }, grows };
}
