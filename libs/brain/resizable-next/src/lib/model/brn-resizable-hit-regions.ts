import type { BrnPx } from '@spartan-ng/brain/core';
import type { BrnOrientation } from './brn-resizable-model';
import { brnPixels } from './brn-resizable-pixels';

export interface BrnRect {
	readonly x: BrnPx;
	readonly y: BrnPx;
	readonly width: BrnPx;
	readonly height: BrnPx;
}

export interface BrnPoint {
	readonly x: BrnPx;
	readonly y: BrnPx;
}

export interface BrnOffsetBox {
	readonly offsetLeft: BrnPx;
	readonly offsetTop: BrnPx;
	readonly offsetWidth: BrnPx;
	readonly offsetHeight: BrnPx;
}

export interface BrnResizeTargetMinimumSize {
	readonly coarse: BrnPx;
	readonly fine: BrnPx;
}

export type BrnPointerPrecision = 'coarse' | 'fine';

export const BRN_RESIZE_TARGET_MINIMUM_SIZE: BrnResizeTargetMinimumSize = {
	coarse: brnPixels(20),
	fine: brnPixels(10),
};

export type BrnGroupChild<Panel, Handle> =
	| { readonly kind: 'panel'; readonly item: Panel; readonly box: BrnOffsetBox; readonly rect: BrnRect }
	| { readonly kind: 'separator'; readonly item: Handle | null; readonly box: BrnOffsetBox; readonly rect: BrnRect }
	| { readonly kind: 'other'; readonly box: BrnOffsetBox; readonly rect: BrnRect };

export interface BrnHitRegion<Panel, Handle> {
	readonly panels: readonly [Panel, Panel];
	readonly handle: Handle | null;
	readonly rect: BrnRect;
}

export interface BrnDistance {
	readonly x: BrnPx;
	readonly y: BrnPx;
}

export function brnSortByOffset<Item extends { readonly box: BrnOffsetBox }>(
	orientation: BrnOrientation,
	items: readonly Item[],
): Item[] {
	const horizontal = orientation === 'horizontal';
	return [...items].sort((a, b) => {
		const delta = horizontal ? a.box.offsetLeft - b.box.offsetLeft : a.box.offsetTop - b.box.offsetTop;
		if (delta !== 0) return delta;
		return horizontal ? a.box.offsetWidth - b.box.offsetWidth : a.box.offsetHeight - b.box.offsetHeight;
	});
}

export function brnRect(x: number, y: number, width: number, height: number): BrnRect {
	return { x: brnPixels(x), y: brnPixels(y), width: brnPixels(width), height: brnPixels(height) };
}

export function brnDoRectsIntersect(a: BrnRect, b: BrnRect): boolean {
	return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function brnDistanceToRect(point: BrnPoint, rect: BrnRect): BrnDistance {
	const right = rect.x + rect.width;
	const bottom = rect.y + rect.height;
	return {
		x: brnPixels(
			point.x >= rect.x && point.x <= right ? 0 : Math.min(Math.abs(point.x - rect.x), Math.abs(point.x - right)),
		),
		y: brnPixels(
			point.y >= rect.y && point.y <= bottom ? 0 : Math.min(Math.abs(point.y - rect.y), Math.abs(point.y - bottom)),
		),
	};
}

function along(orientation: BrnOrientation, distance: BrnDistance): BrnPx {
	return orientation === 'horizontal' ? distance.x : distance.y;
}

export function brnClosestRect(
	orientation: BrnOrientation,
	rects: readonly BrnRect[],
	target: BrnRect,
): BrnRect | null {
	const center = { x: brnPixels(target.x + target.width / 2), y: brnPixels(target.y + target.height / 2) };
	return (
		rects.reduce<{ readonly rect: BrnRect; readonly distance: number } | null>((closest, rect) => {
			const distance = along(orientation, brnDistanceToRect(center, rect));
			return closest === null || distance < closest.distance ? { rect, distance } : closest;
		}, null)?.rect ?? null
	);
}

export function brnHitTargetSize(setting: BrnResizeTargetMinimumSize, precision: BrnPointerPrecision): BrnPx {
	return precision === 'coarse' ? setting.coarse : setting.fine;
}

function widened(rect: BrnRect, minimum: BrnPx): BrnRect {
	const width = Math.max(rect.width, minimum);
	const height = Math.max(rect.height, minimum);
	return brnRect(rect.x - (width - rect.width) / 2, rect.y - (height - rect.height) / 2, width, height);
}

function between(orientation: BrnOrientation, previous: BrnRect, next: BrnRect): BrnRect {
	return orientation === 'horizontal'
		? brnRect(previous.x + previous.width, next.y, next.x - (previous.x + previous.width), next.height)
		: brnRect(next.x, previous.y + previous.height, next.width, next.y - (previous.y + previous.height));
}

function edges(orientation: BrnOrientation, previous: BrnRect, next: BrnRect): readonly [BrnRect, BrnRect] {
	return orientation === 'horizontal'
		? [brnRect(previous.x + previous.width, previous.y, 0, previous.height), brnRect(next.x, next.y, 0, next.height)]
		: [brnRect(previous.x, previous.y + previous.height, previous.width, 0), brnRect(next.x, next.y, next.width, 0)];
}

type Target<Handle> =
	{ readonly handle: Handle; readonly rect: BrnRect } | { readonly handle: null; readonly rect: BrnRect };

interface Walk<Panel, Handle> {
	readonly previous: { readonly item: Panel; readonly rect: BrnRect } | null;
	readonly pending: readonly { readonly handle: Handle; readonly rect: BrnRect }[];
	readonly interleaved: boolean;
	readonly regions: readonly BrnHitRegion<Panel, Handle>[];
}

function targetsBetween<Panel, Handle>(
	orientation: BrnOrientation,
	walk: Walk<Panel, Handle>,
	previous: BrnRect,
	next: BrnRect,
): readonly Target<Handle>[] {
	if (!walk.interleaved) {
		return walk.pending.length > 0 ? walk.pending : [{ handle: null, rect: between(orientation, previous, next) }];
	}
	const [first, second] = edges(orientation, previous, next);
	const [only, ...others] = walk.pending;
	if (only === undefined)
		return [
			{ handle: null, rect: first },
			{ handle: null, rect: second },
		];
	if (others.length > 0) return walk.pending;
	const closest = brnClosestRect(orientation, [previous, next], only.rect);
	return [only, { handle: null, rect: closest === previous ? second : first }];
}

export function brnHitRegions<Panel, Handle>(
	orientation: BrnOrientation,
	children: readonly BrnGroupChild<Panel, Handle>[],
	minimum: BrnPx,
): readonly BrnHitRegion<Panel, Handle>[] {
	const start: Walk<Panel, Handle> = { previous: null, pending: [], interleaved: false, regions: [] };
	return brnSortByOffset(orientation, children).reduce<Walk<Panel, Handle>>((walk, child) => {
		switch (child.kind) {
			case 'panel': {
				const previous = walk.previous;
				const added =
					previous === null
						? []
						: targetsBetween(orientation, walk, previous.rect, child.rect).map((target) => ({
								panels: [previous.item, child.item] as const,
								handle: target.handle,
								rect: widened(target.rect, minimum),
							}));
				return {
					previous: { item: child.item, rect: child.rect },
					pending: [],
					interleaved: false,
					regions: [...walk.regions, ...added],
				};
			}
			case 'separator': {
				const item = child.item;
				if (item === null) return { ...walk, previous: null, pending: [] };
				return { ...walk, pending: [...walk.pending, { handle: item, rect: child.rect }] };
			}
			case 'other': {
				return { ...walk, interleaved: true };
			}
		}
	}, start).regions;
}

export function brnClosestHitRegion<Panel, Handle>(
	orientation: BrnOrientation,
	regions: readonly BrnHitRegion<Panel, Handle>[],
	point: BrnPoint,
): { readonly region: BrnHitRegion<Panel, Handle>; readonly distance: BrnDistance } | null {
	return regions.reduce<{ readonly region: BrnHitRegion<Panel, Handle>; readonly distance: BrnDistance } | null>(
		(closest, region) => {
			const distance = brnDistanceToRect(point, region.rect);
			return closest === null || along(orientation, distance) <= along(orientation, closest.distance)
				? { region, distance }
				: closest;
		},
		null,
	);
}

export function brnMatchHitRegion<Panel, Handle>(
	orientation: BrnOrientation,
	regions: readonly BrnHitRegion<Panel, Handle>[],
	point: BrnPoint,
): BrnHitRegion<Panel, Handle> | null {
	const closest = brnClosestHitRegion(orientation, regions, point);
	return closest !== null && closest.distance.x <= 0 && closest.distance.y <= 0 ? closest.region : null;
}
