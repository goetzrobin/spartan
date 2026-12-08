import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, test } from 'vitest';
import { harness } from './brn-resizable-harness.test';
import {
	brnDistanceToRect,
	brnDoRectsIntersect,
	type BrnGroupChild,
	brnHitRegions,
	brnMatchHitRegion,
	type BrnOffsetBox,
	brnRect,
	type BrnRect,
	brnSortByOffset,
} from './brn-resizable-hit-regions';
import type { BrnOrientation } from './brn-resizable-model';

type Child = BrnGroupChild<string, string>;

function box(x: number, y: number, width: number, height: number): BrnOffsetBox {
	return { offsetLeft: brnPx(x), offsetTop: brnPx(y), offsetWidth: brnPx(width), offsetHeight: brnPx(height) };
}

function panel(id: string, x: number, y: number, width: number, height: number): Child {
	return { kind: 'panel', item: id, box: box(x, y, width, height), rect: brnRect(x, y, width, height) };
}

function separator(id: string, x: number, y: number, width: number, height: number): Child {
	return { kind: 'separator', item: id, box: box(x, y, width, height), rect: brnRect(x, y, width, height) };
}

function other(x: number, y: number, width: number, height: number): Child {
	return { kind: 'other', box: box(x, y, width, height), rect: brnRect(x, y, width, height) };
}

function serialize(children: readonly Child[], orientation: BrnOrientation = 'horizontal'): string[] {
	return brnHitRegions(orientation, children, brnPx(10)).map(
		(region) =>
			`${region.panels.join('|')} ${region.rect.x},${region.rect.y} ${region.rect.width}x${region.rect.height}${
				region.handle === null ? '' : ` ${region.handle}`
			}`,
	);
}

function point(x: number, y: number): { x: ReturnType<typeof brnPx>; y: ReturnType<typeof brnPx> } {
	return { x: brnPx(x), y: brnPx(y) };
}

describe('sortByElementOffset', () => {
	const item = (x: number, y: number, width: number, height: number) => ({
		box: box(x, y, width, height),
		name: `${x},${y} ${width}x${height}`,
	});

	test('should handle empty elements array [rrp-66]', () => {
		expect(brnSortByOffset('horizontal', [])).toEqual([]);
	});

	test('should sort horizontal elements [rrp-67]', () => {
		const sorted = brnSortByOffset('horizontal', [item(20, 0, 10, 10), item(0, 0, 10, 10), item(10, 0, 10, 10)]);
		expect(sorted.map((entry) => entry.name)).toEqual(['0,0 10x10', '10,0 10x10', '20,0 10x10']);
	});

	test('should prioritize smaller elements if offsets are the same [rrp-68]', () => {
		const sorted = brnSortByOffset('horizontal', [item(0, 0, 20, 10), item(0, 0, 5, 10), item(0, 0, 10, 10)]);
		expect(sorted.map((entry) => entry.name)).toEqual(['0,0 5x10', '0,0 10x10', '0,0 20x10']);
	});

	test('should sort vertical elements [rrp-69]', () => {
		const sorted = brnSortByOffset('vertical', [item(0, 20, 10, 10), item(0, 0, 10, 10), item(0, 10, 10, 10)]);
		expect(sorted.map((entry) => entry.name)).toEqual(['0,0 10x10', '0,10 10x10', '0,20 10x10']);
	});

	test('should prioritize smaller elements if offsets are the same [rrp-70]', () => {
		const sorted = brnSortByOffset('vertical', [item(0, 0, 10, 20), item(0, 0, 10, 5), item(0, 0, 10, 10)]);
		expect(sorted.map((entry) => entry.name)).toEqual(['0,0 10x5', '0,0 10x10', '0,0 10x20']);
	});
});

describe('calculateHitRegions', () => {
	test('empty panels [rrp-124]', () => {
		expect(serialize([])).toEqual([]);
	});

	test('one panel [rrp-125]', () => {
		expect(serialize([panel('a', 0, 0, 10, 50)])).toEqual([]);
	});

	test('two panels [rrp-126]', () => {
		expect(serialize([panel('left', 0, 0, 50, 50), panel('right', 50, 0, 50, 50)])).toEqual(['left|right 45,0 10x50']);
	});

	test('three panels [rrp-127]', () => {
		expect(
			serialize([panel('left', 0, 0, 40, 50), panel('center', 40, 0, 40, 50), panel('right', 80, 0, 40, 50)]),
		).toEqual(['left|center 35,0 10x50', 'center|right 75,0 10x50']);
	});

	test('panels and explicit separators [rrp-128]', () => {
		expect(
			serialize([
				panel('left', 0, 0, 40, 50),
				separator('s-left', 40, 0, 10, 50),
				panel('center', 50, 0, 40, 50),
				separator('s-right', 90, 0, 10, 50),
				panel('right', 100, 0, 40, 50),
			]),
		).toEqual(['left|center 40,0 10x50 s-left', 'center|right 90,0 10x50 s-right']);
	});

	test('panels and some explicit separators [rrp-129]', () => {
		expect(
			serialize([
				panel('a', 0, 0, 40, 50),
				panel('b', 40, 0, 40, 50),
				separator('s', 80, 0, 5, 50),
				panel('c', 85, 0, 40, 50),
			]),
		).toEqual(['a|b 35,0 10x50', 'b|c 77.5,0 10x50 s']);
	});

	test('mixed panels and non-panel children [rrp-130]', () => {
		expect(
			serialize([
				other(0, 0, 10, 50),
				panel('a', 10, 0, 50, 50),
				panel('b', 60, 0, 50, 50),
				other(110, 0, 10, 50),
				panel('c', 120, 0, 50, 50),
				panel('d', 170, 0, 50, 50),
				other(220, 0, 10, 50),
			]),
		).toEqual(['a|b 55,0 10x50', 'b|c 105,0 10x50', 'b|c 115,0 10x50', 'c|d 165,0 10x50']);
	});

	test('CSS styles (e.g. padding and flex gap) [rrp-131]', () => {
		expect(
			serialize([panel('left', 10, 10, 50, 40), panel('center', 70, 10, 50, 40), panel('right', 130, 10, 50, 40)]),
		).toEqual(['left|center 60,10 10x40', 'center|right 120,10 10x40']);
	});

	test('out of order children (e.g. dynamic rendering) [rrp-132]', () => {
		expect(
			serialize([panel('left', 0, 0, 50, 50), panel('right', 100, 0, 50, 50), panel('center', 50, 0, 50, 50)]),
		).toEqual(['left|center 45,0 10x50', 'center|right 95,0 10x50']);
	});

	test('should sort elements and separators by offset [rrp-133]', () => {
		expect(
			serialize([
				panel('d', 200, 0, 60, 50),
				panel('b', 70, 0, 60, 50),
				panel('a', 0, 0, 60, 50),
				panel('c', 130, 0, 60, 50),
				separator('right', 190, 0, 10, 50),
				separator('left', 60, 0, 10, 50),
			]),
		).toEqual(['a|b 60,0 10x50 left', 'b|c 125,0 10x50', 'c|d 190,0 10x50 right']);
	});
});

describe('doRectsIntersect', () => {
	const empty = brnRect(0, 0, 0, 0);
	const rect = brnRect(25, 25, 50, 50);
	const fork = (partial: Partial<Record<keyof BrnRect, number>>): BrnRect =>
		brnRect(partial.x ?? 25, partial.y ?? 25, partial.width ?? 50, partial.height ?? 50);

	test('should handle empty rects [rrp-284]', () => {
		expect(brnDoRectsIntersect(empty, empty)).toBe(false);
	});

	test('should support fully overlapping rects [rrp-285]', () => {
		for (const other of [
			rect,
			fork({ x: 35, width: 30 }),
			fork({ y: 35, height: 30 }),
			fork({ x: 35, y: 35, width: 30, height: 30 }),
		]) {
			expect(brnDoRectsIntersect(rect, other)).toBe(true);
		}
		expect(brnDoRectsIntersect(rect, fork({ x: 10, width: 100 }))).toBe(true);
		expect(brnDoRectsIntersect(rect, fork({ y: 10, height: 100 }))).toBe(true);
	});

	test.each([[{ x: 0 }], [{ y: 0 }]])('should support partially overlapping rects: %o [rrp-286]', (partial) => {
		expect(brnDoRectsIntersect(rect, fork(partial))).toBe(true);
		expect(brnDoRectsIntersect(fork(partial), rect)).toBe(true);
	});

	test.each([
		[{ x: 100 }],
		[{ x: -100 }],
		[{ y: 100 }],
		[{ y: -100 }],
		[{ x: -100, y: -100 }],
		[{ x: 100, y: 100 }],
		[{ x: -25 }],
		[{ x: 75 }],
		[{ y: -25 }],
		[{ y: 75 }],
		[{ x: -25, y: -25 }],
		[{ x: 75, y: 75 }],
	])('should support non-overlapping rects: %o [rrp-287]', (partial) => {
		expect(brnDoRectsIntersect(rect, fork(partial))).toBe(false);
		expect(brnDoRectsIntersect(fork(partial), rect)).toBe(false);
	});

	test('should support all negative coordinates [rrp-288]', () => {
		expect(brnDoRectsIntersect(brnRect(-100, -100, 50, 50), brnRect(-110, -90, 50, 50))).toBe(true);
	});
});

describe('findMatchingHitRegions', () => {
	const match = (
		children: readonly Child[],
		at: ReturnType<typeof point>,
		orientation: BrnOrientation = 'horizontal',
	) => brnMatchHitRegion(orientation, brnHitRegions(orientation, children, brnPx(10)), at);

	test('empty groups [rrp-289]', () => {
		expect(match([], point(0, 0))).toBeNull();
	});

	test('group with no separator [rrp-290]', () => {
		const found = match([panel('left', 0, 0, 50, 50), panel('right', 50, 0, 50, 50)], point(50, 0));
		expect(found?.panels).toEqual(['left', 'right']);
		expect(found?.handle).toBeNull();
	});

	test('group with separator [rrp-291]', () => {
		const found = match(
			[panel('left', 0, 0, 50, 50), separator('s', 50, 0, 20, 50), panel('right', 70, 0, 50, 50)],
			point(60, 0),
		);
		expect(found?.panels).toEqual(['left', 'right']);
		expect(found?.handle).toBe('s');
	});

	test('nested groups [rrp-292]', () => {
		const at = point(50, 25);
		expect(match([panel('left', 0, 0, 50, 50), panel('right', 50, 0, 50, 50)], at)?.panels).toEqual(['left', 'right']);
		expect(match([panel('top', 0, 0, 50, 25), panel('bottom', 0, 25, 50, 25)], at, 'vertical')?.panels).toEqual([
			'top',
			'bottom',
		]);
	});

	test('a point outside every region matches nothing', () => {
		expect(match([panel('left', 0, 0, 50, 50), panel('right', 50, 0, 50, 50)], point(20, 0))).toBeNull();
	});
});

describe('getDistanceBetweenPointAndRect', () => {
	const rect = brnRect(25, 25, 100, 50);

	test('should report the distance between the nearest border and an external point [rrp-295]', () => {
		expect(brnDistanceToRect(point(5, 10), rect)).toEqual({ x: 20, y: 15 });
		expect(brnDistanceToRect(point(175, 100), rect)).toEqual({ x: 50, y: 25 });
	});

	test('should report the distance between the nearest border and an external point alt [rrp-296]', () => {
		expect(brnDistanceToRect(point(35, 10), rect)).toEqual({ x: 0, y: 15 });
		expect(brnDistanceToRect(point(175, 75), rect)).toEqual({ x: 50, y: 0 });
	});

	test('should report the distance between the nearest border and an internal point [rrp-297]', () => {
		expect(brnDistanceToRect(point(35, 55), rect)).toEqual({ x: 0, y: 0 });
		expect(brnDistanceToRect(point(110, 70), rect)).toEqual({ x: 0, y: 0 });
	});
});

describe('a disabled group', () => {
	test('should skip disabled groups [rrp-293]', () => {
		const group = harness([{ panelId: 'left' }, { panelId: 'right' }], { disabled: true });
		const before = group.layout();
		const commands = group.send({
			type: 'pointer-pressed',
			pointerId: 1,
			button: 0,
			position: brnPx(500),
			region: { panels: ['left', 'right'], handle: null },
		});
		expect(commands).toEqual([]);
		expect(group.state()).toMatchObject({ kind: 'live', layout: { kind: 'resolved', interaction: { kind: 'idle' } } });
		group.send({ type: 'pointer-moved', pointerId: 1, position: brnPx(900), region: null });
		expect(group.layout()).toEqual(before);
	});
});
