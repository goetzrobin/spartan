import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, it } from 'vitest';
import {
	brnMessageScrollerContentBottom,
	brnMessageScrollerElementScrollTop,
	brnMessageScrollerFirstVisible,
	brnMessageScrollerHasMultipleNewAnchors,
	brnMessageScrollerLastAnchor,
	brnMessageScrollerMaxScrollTop,
	brnMessageScrollerNewAnchor,
	brnMessageScrollerScrollableOf,
	brnMessageScrollerTailSpacer,
	brnMessageScrollerUnhandledAnchor,
	brnMessageScrollerVisibilityOf,
} from './brn-message-scroller-geometry';
import type { BrnMessageScrollerItemProbe } from './brn-message-scroller-model';
import { item, measurement } from './brn-message-scroller-table-fixture.test';

function padded(scrollTop: number, start: number, end: number, items: readonly BrnMessageScrollerItemProbe<string>[]) {
	return measurement(scrollTop, items, { paddingStart: brnPx(start), paddingEnd: brnPx(end) });
}

function anchors(specs: readonly (readonly [string, boolean])[]): BrnMessageScrollerItemProbe<string>[] {
	return specs.map(([id, anchor]) => item(id, 0, 0, anchor));
}

describe('getElementScrollTop', () => {
	it('aligns to start by subtracting content padding and margin [old-msc-12, msc-1]', () => {
		const view = padded(0, 10, 10, [item('a', 100, 50)]);
		expect(brnMessageScrollerElementScrollTop(view.items[0]!, 'start', 5, view)).toBe(85);
	});

	it('centers the element within the padded inset [old-msc-13, msc-2]', () => {
		const view = padded(0, 20, 20, [item('a', 300, 40)]);
		expect(brnMessageScrollerElementScrollTop(view.items[0]!, 'center', 0, view)).toBe(220);
	});

	it('aligns to end against the viewport bottom [old-msc-14, msc-3]', () => {
		const view = padded(0, 0, 8, [item('a', 300, 50)]);
		expect(brnMessageScrollerElementScrollTop(view.items[0]!, 'end', 0, view)).toBe(158);
	});

	it('returns the current scrollTop when nearest and already visible [old-msc-15, msc-4]', () => {
		const view = padded(50, 0, 0, [item('a', 60, 40)]);
		expect(brnMessageScrollerElementScrollTop(view.items[0]!, 'nearest', 0, view)).toBe(50);
	});

	it('scrolls up to reveal an element above the viewport when nearest [old-msc-16, msc-5]', () => {
		const view = padded(300, 0, 0, [item('a', -100, 40)]);
		expect(brnMessageScrollerElementScrollTop(view.items[0]!, 'nearest', 0, view)).toBe(200);
	});
});

describe('getContentBottom', () => {
	it('returns padding sum when there are no items [old-msc-17, msc-6]', () => {
		expect(brnMessageScrollerContentBottom(padded(0, 12, 8, []))).toBe(20);
	});

	it('measures from the lowest item bottom plus end padding [old-msc-18, msc-7]', () => {
		const view = padded(30, 0, 16, [item('a', 0, 100), item('b', 100, 150)]);
		expect(brnMessageScrollerContentBottom(view)).toBe(296);
	});
});

describe('getNewScrollAnchor / getLastScrollAnchor', () => {
	it('finds the first anchor at or after the previous item count [old-msc-20, msc-9]', () => {
		const items = anchors([
			['a', true],
			['b', false],
			['c', true],
			['d', true],
		]);
		expect(brnMessageScrollerNewAnchor(items, 1)).toBe(items[2]);
	});

	it('returns null when no anchor exists after the boundary [old-msc-21, msc-10]', () => {
		const items = anchors([
			['a', true],
			['b', false],
			['c', false],
		]);
		expect(brnMessageScrollerNewAnchor(items, 1)).toBeNull();
	});

	it('finds the last anchor scanning from the end [old-msc-22, msc-11]', () => {
		const items = anchors([
			['a', true],
			['b', true],
			['c', false],
		]);
		expect(brnMessageScrollerLastAnchor(items)).toBe(items[1]);
	});

	it('returns null when there are no anchors [old-msc-23, msc-12]', () => {
		expect(
			brnMessageScrollerLastAnchor(
				anchors([
					['a', false],
					['b', false],
				]),
			),
		).toBeNull();
	});
});

describe('getUnanchoredScrollAnchor', () => {
	it('returns the first anchor that has not been handled yet [old-msc-24, msc-13]', () => {
		const items = anchors([
			['a', true],
			['b', true],
		]);
		expect(brnMessageScrollerUnhandledAnchor(items, [])).toBe(items[0]);
		expect(brnMessageScrollerUnhandledAnchor(items, ['a'])).toBe(items[1]);
	});

	it('returns null when every anchor has already been handled [old-msc-25, msc-14]', () => {
		expect(brnMessageScrollerUnhandledAnchor(anchors([['a', true]]), ['a'])).toBeNull();
	});
});

describe('getMessageScrollerScrollable', () => {
	it('treats sub-threshold gaps at both edges as not scrollable [old-msc-27, msc-16]', () => {
		const view = padded(5, 0, 0, [item('a', 199, 0)]);
		expect(brnMessageScrollerScrollableOf(view, brnPx(8))).toMatchObject({ start: false, end: false });
	});

	it('can scroll toward both edges past the threshold [old-msc-28, msc-17]', () => {
		const view = padded(100, 0, 0, [item('a', 900, 100)]);
		expect(brnMessageScrollerScrollableOf(view, brnPx(8))).toMatchObject({ start: true, end: true });
	});
});

describe('getMaxScrollTop', () => {
	it('returns scrollHeight minus clientHeight, clamped at zero [old-msc-29]', () => {
		expect(brnMessageScrollerMaxScrollTop(measurement(0, [], { scrollHeight: brnPx(500) }))).toBe(300);
		expect(brnMessageScrollerMaxScrollTop(measurement(0, [], { scrollHeight: brnPx(100) }))).toBe(0);
	});
});

describe('hasMultipleNewScrollAnchors', () => {
	it('is false for a single new anchor and true for two [old-msc-31]', () => {
		const items = anchors([
			['a', true],
			['b', false],
			['c', true],
			['d', true],
		]);
		expect(brnMessageScrollerHasMultipleNewAnchors(items, 2)).toBe(true);
		expect(brnMessageScrollerHasMultipleNewAnchors(items, 3)).toBe(false);
		expect(brnMessageScrollerHasMultipleNewAnchors(items, 4)).toBe(false);
	});
});

describe('getTailSpacerHeight', () => {
	it('returns the gap from content bottom to the viewport bottom at scrollTop [old-msc-33]', () => {
		expect(brnMessageScrollerTailSpacer(padded(50, 0, 0, [item('a', 0, 100)]), 50)).toBe(100);
	});
});

describe('getFirstVisibleMessageItem', () => {
	it('returns the first message row intersecting the viewport [old-msc-36]', () => {
		const view = measurement(0, [item('a', -50, 40), item('b', 20, 40), item('c', 250, 40)]);
		expect(brnMessageScrollerFirstVisible(view)).toBe(view.items[1]);
	});

	it('skips rows without a messageId [old-msc-37]', () => {
		const view = measurement(0, [{ ...item('x', 0, 40), messageId: null }, item('b', 40, 40)]);
		expect(brnMessageScrollerFirstVisible(view)).toBe(view.items[1]);
	});
});

describe('getMessageScrollerVisibilityState', () => {
	it('uses layout fallback when IntersectionObserver is unavailable [old-msc-39]', () => {
		const view = measurement(0, [item('a', 0, 40, true), item('b', 80, 40), item('c', 300, 40)]);
		const state = brnMessageScrollerVisibilityOf(view, 64, 'by-layout');
		expect(state.currentAnchorId).toBe('a');
		expect(state.visibleMessageIds).toEqual(['b']);
	});

	it('uses the observer set for non-anchor visibility when IO is available [old-msc-40]', () => {
		const view = measurement(0, [item('a', 100, 40, true), item('b', 140, 40)]);
		const state = brnMessageScrollerVisibilityOf(view, 64, ['b']);
		expect(state.currentAnchorId).toBeNull();
		expect(state.visibleMessageIds).toEqual(['b']);
	});
});
