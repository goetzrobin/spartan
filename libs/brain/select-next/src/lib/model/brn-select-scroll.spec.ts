import { describe, expect, it } from 'vitest';
import { brnSelectArrowVisible, brnSelectHidesListScrollbar } from './brn-select-derived';
import { brnSelectArrowsOf, brnSelectNormalizedScroll, brnSelectScrollTarget } from './brn-select-scroll';
import {
	after,
	describeCommands,
	type Event,
	listed,
	measure,
	opened,
	px,
	single,
	step,
} from './brn-select-table-fixture.test';

const TOLERANCE = px(1);
const ANCHORED = { alignItemWithTrigger: false };
const open = opened(single('banana'));
const hover: Event = { type: 'arrow-hovered', direction: 'down', moved: true, arrowHeight: px(10) };
const relit: Event = { type: 'item-hovered', key: 'c', pointerType: 'mouse', moved: true };
const scrolled = (scrollTop: number): Event => ({
	type: 'list-measured',
	source: { kind: 'popup' },
	metrics: { scrollTop: px(scrollTop), maxScrollTop: px(60) },
});

describe('utils/scrollEdges.ts normalizeScrollOffset', () => {
	it.each([
		[0.5, 60, 0],
		[59.2, 60, 60],
		[30, 60, 30],
		[-5, 60, 0],
		[80, 60, 60],
		[5, 0, 0],
		[0.4, 1, 0],
		[0.6, 1, 1],
	])('snaps %d of %d to %d within one pixel of an edge', (value, max, expected) => {
		expect(brnSelectNormalizedScroll(px(value), px(max), TOLERANCE)).toBe(expected);
	});
});

describe('select/root/SelectRoot.tsx handleScrollArrowVisibility', () => {
	it.each([
		[0, { up: false, down: true }],
		[30, { up: true, down: true }],
		[60, { up: true, down: false }],
		[59.5, { up: true, down: false }],
	])('at scrollTop %d the arrows are %o', (scrollTop, arrows) => {
		expect(brnSelectArrowsOf({ scrollTop: px(scrollTop), maxScrollTop: px(60) }, TOLERANCE)).toEqual(arrows);
	});

	it('shows no arrow for a list that does not scroll', () => {
		expect(brnSelectArrowsOf({ scrollTop: px(0), maxScrollTop: px(0) }, TOLERANCE)).toEqual({ up: false, down: false });
	});
});

describe('select/scroll-arrow/SelectScrollArrow.tsx', () => {
	it('visible: follows the scroll position of the open popup', () => {
		const state = after(opened(single('banana'), ANCHORED), [scrolled(30)], ANCHORED);
		expect(brnSelectArrowVisible(state, 'up')).toBe(true);
		expect(brnSelectArrowVisible(state, 'down')).toBe(true);
	});

	it('visible: never for a popup opened by touch, where an arrow cannot be hovered', () => {
		const touch = after(listed(single('banana')), [{ type: 'popup-opened' }, scrolled(30)], { openInput: 'touch' });
		expect(touch).toMatchObject({ arrows: { up: true, down: true } });
		expect(brnSelectArrowVisible(touch, 'up')).toBe(false);
	});

	it('visible: stays hidden while a popup opened by touch animates out, when the popover no longer names the input', () => {
		const touch = after(listed(single('banana')), [{ type: 'popup-opened' }, scrolled(30)], { openInput: 'touch' });
		const closing = after(touch, [{ type: 'popup-closed' }], { openInput: null });
		expect(closing).toMatchObject({ kind: 'closing', arrows: { up: true, down: true }, openedBy: 'touch' });
		expect(brnSelectArrowVisible(closing, 'up')).toBe(false);
		expect(brnSelectArrowVisible(closing, 'down')).toBe(false);
	});

	it('prepareUnmount: stays visible while the popup animates out and hides once it is unmounted', () => {
		const closing = after(opened(single('banana'), ANCHORED), [scrolled(30), { type: 'popup-closed' }], ANCHORED);
		expect(brnSelectArrowVisible(closing, 'up')).toBe(true);
		expect(brnSelectArrowVisible(after(closing, [{ type: 'popup-hidden' }]), 'up')).toBe(false);
	});

	it('onMouseMove: clears the highlight and schedules the first scroll after 40 ms', () => {
		expect(describeCommands(step(open, hover).commands)).toBe('lit none@-1 none, focus popup, start scroll-tick 40');
	});

	it('onMouseMove: a move that did not move the pointer starts nothing', () => {
		expect(step(open, { ...hover, moved: false }).commands).toEqual([]);
	});

	it('onMouseMove: continuous movement does not postpone the scheduled scroll', () => {
		expect(step(after(open, [hover]), hover).commands).toEqual([]);
	});

	it('onMouseLeave: stops auto-scrolling', () => {
		const result = step(after(open, [hover]), { type: 'arrow-left' });
		expect(describeCommands(result.commands)).toBe('cancel scroll-tick');
		expect(step(result.state, { type: 'scroll-tick-elapsed', measure: measure(20) }).commands).toEqual([]);
	});

	it('scrollNextItem: scrolls one item further and schedules the next tick', () => {
		const result = step(after(open, [hover, relit]), { type: 'scroll-tick-elapsed', measure: measure(20) });
		expect(describeCommands(result.commands)).toBe('lit none@-1 none, focus popup, scroll 40, start scroll-tick 40');
	});

	it('scrollNextItem: snaps a sub-pixel offset to the exact edge and then stops', () => {
		const up = after(open, [{ type: 'arrow-hovered', direction: 'up', moved: true, arrowHeight: px(10) }, relit]);
		const result = step(up, { type: 'scroll-tick-elapsed', measure: measure(0.5) });
		expect(describeCommands(result.commands)).toBe('lit none@-1 none, focus popup, scroll 0');
		expect(result.state).toMatchObject({ autoScroll: null, arrows: { up: false, down: true } });
	});

	it('a tick leaves the highlight alone when nothing is highlighted', () => {
		const result = step(after(open, [hover]), { type: 'scroll-tick-elapsed', measure: measure(20) });
		expect(describeCommands(result.commands)).toBe('scroll 40, start scroll-tick 40');
	});

	it('stops when the tick finds no scroller to measure', () => {
		const result = step(after(open, [hover]), { type: 'scroll-tick-elapsed', measure: null });
		expect(result.commands).toEqual([]);
		expect(result.state).toMatchObject({ autoScroll: null });
	});

	it('scrollNextItem: a popup without registered items keeps ticking without a target', () => {
		const result = step(after(open, [hover, relit]), {
			type: 'scroll-tick-elapsed',
			measure: measure(20, { items: [] }),
		});
		expect(describeCommands(result.commands)).toBe('lit none@-1 none, focus popup, start scroll-tick 40');
	});

	it('scrollNextItem: stops at once when the popup is already at its edge', () => {
		const result = step(after(open, [hover, relit]), { type: 'scroll-tick-elapsed', measure: measure(60) });
		expect(describeCommands(result.commands)).toBe('lit none@-1 none, focus popup');
	});
});

describe('select/scroll-arrow/SelectScrollArrow.tsx getTargetScrollTop', () => {
	it.each([
		[0, 10],
		[10, 40],
		[40, 60],
	])('down from %d reveals the next item below the arrow at %d', (from, to) => {
		expect(brnSelectScrollTarget(measure(from), { direction: 'down', arrowHeight: px(10) }, TOLERANCE)).toBe(to);
	});

	it.each([
		[60, 50],
		[50, 20],
		[20, 0],
		[5, 0],
	])('up from %d reveals the previous item under the arrow at %d', (from, to) => {
		expect(brnSelectScrollTarget(measure(from), { direction: 'up', arrowHeight: px(10) }, TOLERANCE)).toBe(to);
	});

	it('down goes to the maximum when every item is already visible', () => {
		expect(
			brnSelectScrollTarget(
				measure(0, { clientHeight: px(200) }),
				{ direction: 'down', arrowHeight: px(10) },
				TOLERANCE,
			),
		).toBe(60);
	});

	it('takes the height of the arrow from the hover that started the scroll', () => {
		const tall: Event = { type: 'arrow-hovered', direction: 'down', moved: true, arrowHeight: px(25) };
		const tick: Event = { type: 'scroll-tick-elapsed', measure: measure(0) };
		const scrolling = step(open, tall).state;
		expect(scrolling).toMatchObject({ autoScroll: { direction: 'down', arrowHeight: 25 } });
		expect(describeCommands(step(scrolling, tick).commands)).toContain('scroll 25');
		expect(describeCommands(step(step(open, hover).state, tick).commands)).toContain('scroll 10');
	});
});

describe('select/scroll-arrow/SelectScrollArrow.tsx hasScrollArrows', () => {
	const added: Event = { type: 'scroll-arrow-added' };
	const removed: Event = { type: 'scroll-arrow-removed' };
	const closed = listed(single('banana'));

	it('counts the scroll arrows that are mounted, in every state of the popup', () => {
		expect(after(closed, [added, added])).toMatchObject({ parts: { scrollArrows: 2 } });
		expect(after(open, [added, added, removed])).toMatchObject({ parts: { scrollArrows: 1 } });
		expect(after(open, [added, { type: 'popup-closed' }, removed])).toMatchObject({ parts: { scrollArrows: 0 } });
	});

	it('ignores the removal of an arrow that was never counted', () => {
		expect(step(closed, removed).result.decision).toBe('ignored');
		expect(after(closed, [removed])).toMatchObject({ parts: { scrollArrows: 0 } });
	});

	it('hides the scrollbar of the list while an arrow is mounted', () => {
		expect(brnSelectHidesListScrollbar(open)).toBe(false);
		expect(brnSelectHidesListScrollbar(after(open, [added]))).toBe(true);
		expect(brnSelectHidesListScrollbar(after(open, [added, removed]))).toBe(false);
		expect(brnSelectHidesListScrollbar(after(closed, [added]))).toBe(true);
	});

	it('keeps the scrollbar of a popup opened by touch, where the arrows never show, also while it closes', () => {
		const touch = after(closed, [added, { type: 'popup-opened' }], { openInput: 'touch' });
		expect(brnSelectHidesListScrollbar(touch)).toBe(false);
		const closing = after(touch, [{ type: 'popup-closed' }], { openInput: null });
		expect(brnSelectHidesListScrollbar(closing)).toBe(false);
	});
});
