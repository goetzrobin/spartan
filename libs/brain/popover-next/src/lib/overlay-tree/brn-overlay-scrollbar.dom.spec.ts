import { TestBed } from '@angular/core/testing';
import type { BrnOverlayPressPolicy } from '../model/brn-overlay-press-policy';
import type { BrnOverlayMembership } from './brn-overlay-registration';
import { brnPressSpot } from './brn-overlay-scrollbar';
import { BrnOverlayTree } from './brn-overlay-tree';

const BAR = 10;

function scroller(style = ''): HTMLElement {
	const box = document.createElement('div');
	box.style.cssText = `position: fixed; box-sizing: border-box; left: 300px; top: 50px; width: 200px; height: 200px; overflow: auto; ${style}`;
	const content = box.appendChild(document.createElement('div'));
	content.style.cssText = 'width: 900px; height: 900px';
	return box;
}

function withBars(box: HTMLElement): HTMLElement {
	const { clientWidth, clientHeight } = box;
	Object.defineProperties(box, {
		clientWidth: { value: clientWidth - BAR },
		clientHeight: { value: clientHeight - BAR },
	});
	return box;
}

function press(target: Element, type: string, clientX: number, clientY: number, init: PointerEventInit = {}): void {
	const options = { bubbles: true, composed: true, clientX, clientY, pointerType: 'mouse', ...init };
	target.dispatchEvent(type.startsWith('pointer') ? new PointerEvent(type, options) : new MouseEvent(type, options));
}

describe('brnPressSpot, read in a capture listener on the document', () => {
	let added: Element[];
	let spots: string[];
	const read = (event: MouseEvent) => {
		spots.push(brnPressSpot(event));
	};

	beforeEach(() => {
		added = [];
		spots = [];
		for (const type of ['pointerdown', 'click'] as const) document.addEventListener(type, read, true);
	});

	afterEach(() => {
		for (const type of ['pointerdown', 'click'] as const) document.removeEventListener(type, read, true);
		for (const node of added) node.remove();
	});

	function add<Added extends Element>(element: Added): Added {
		added.push(element);
		return document.body.appendChild(element);
	}

	function spot(target: Element, x: number, y: number): string | undefined {
		press(target, 'pointerdown', x, y);
		return spots.at(-1);
	}

	it('finds the vertical and the horizontal scrollbar, and the content beside them', () => {
		const box = withBars(add(scroller()));
		expect(spot(box, 495, 100)).toBe('scrollbar');
		expect(spot(box, 350, 245)).toBe('scrollbar');
		expect(spot(box, 350, 100)).toBe('content');
	});

	it('finds the vertical scrollbar on the left in RTL', () => {
		const box = withBars(add(scroller('direction: rtl')));
		expect(spot(box, 305, 100)).toBe('scrollbar');
		expect(spot(box, 320, 100)).toBe('content');
		expect(spot(box, 495, 100)).toBe('content');
	});

	it('takes the pixels of the scrollbar and not the one after it', () => {
		const ltr = withBars(add(scroller('border: 1px solid')));
		expect([488, 489, 498, 499].map((x) => spot(ltr, x, 100))).toEqual([
			'content',
			'scrollbar',
			'scrollbar',
			'content',
		]);
		const rtl = withBars(add(scroller('direction: rtl')));
		expect([300, 309, 310].map((x) => spot(rtl, x, 100))).toEqual(['scrollbar', 'scrollbar', 'content']);
	});

	it('does not take the first pixel for a scrollbar in RTL when scrollbars take no space', () => {
		expect(spot(add(scroller('direction: rtl')), 300, 100)).toBe('content');
	});

	it.each(['ltr', 'rtl'])('does not take a border for a scrollbar in %s', (direction) => {
		const box = add(scroller(`border: 20px solid; direction: ${direction}`));
		for (const [x, y] of [
			[310, 100],
			[490, 100],
			[400, 60],
			[400, 240],
		] as const)
			expect(spot(box, x, y)).toBe('content');
	});

	it.each([
		{ name: 'does not scroll', style: 'overflow: hidden' },
		{ name: 'has nothing to scroll', style: 'overflow: scroll' },
	])('does not take a gutter for a scrollbar when the element $name', ({ name, style }) => {
		const box = add(scroller(style));
		if (name === 'has nothing to scroll') box.replaceChildren();
		withBars(box);
		if (name === 'has nothing to scroll') {
			Object.defineProperties(box, { scrollWidth: { value: 190 }, scrollHeight: { value: 190 } });
		}
		expect(spot(box, 495, 100)).toBe('content');
	});

	it('measures an element in a shadow root from its own box, not from the shadow host', () => {
		const root = add(document.createElement('div')).attachShadow({ mode: 'open' });
		const box = withBars(root.appendChild(scroller('border: 5px solid; width: 210px')));
		expect(spot(box, 355, 100)).toBe('content');
		expect(spot(box, 492, 100)).toBe('content');
		expect(spot(box, 500, 100)).toBe('scrollbar');
		expect(spot(box, 507, 100)).toBe('content');
	});

	it('measures a scaled element in a shadow root in its own pixels', () => {
		const root = add(document.createElement('div')).attachShadow({ mode: 'open' });
		const box = withBars(root.appendChild(scroller('transform: scale(2); transform-origin: 0 0')));
		expect(spot(box, 660, 200)).toBe('content');
		expect(spot(box, 690, 200)).toBe('scrollbar');
	});

	it.each([
		{ direction: 'ltr', content: [304, 484], bar: 496 },
		{ direction: 'rtl', content: [316, 496], bar: 304 },
	])('takes only one of two stable gutters for the scrollbar in $direction', ({ direction, content, bar }) => {
		const box = add(scroller(`direction: ${direction}; scrollbar-gutter: stable both-edges`));
		Object.defineProperty(box, 'clientWidth', { value: 200 - 2 * BAR });
		for (const x of content) expect(spot(box, x, 100)).toBe('content');
		expect(spot(box, bar, 100)).toBe('scrollbar');
	});

	it('takes the corner between two scrollbars and the resize handle for content, as Chromium sends a click there', () => {
		const both = withBars(add(scroller()));
		expect(spot(both, 495, 245)).toBe('content');
		expect(spot(withBars(add(scroller('direction: rtl'))), 305, 245)).toBe('content');
		const resizable = add(scroller('resize: vertical'));
		Object.defineProperty(resizable, 'clientWidth', { value: 200 - BAR });
		expect(spot(resizable, 495, 100)).toBe('scrollbar');
		expect(spot(resizable, 495, 245)).toBe('content');
	});

	describe('on the page', () => {
		const page = document.documentElement;
		const [width, height] = [page.clientWidth - BAR, page.clientHeight - BAR];

		beforeEach(() => {
			Object.defineProperties(page, {
				clientWidth: { value: width, configurable: true },
				clientHeight: { value: height, configurable: true },
			});
		});

		afterEach(() => {
			Reflect.deleteProperty(page, 'clientWidth');
			Reflect.deleteProperty(page, 'clientHeight');
			window.scrollTo(0, 0);
		});

		it('takes only its edges for a scrollbar, however far it is scrolled', () => {
			add(document.createElement('div')).style.cssText = 'width: 4000px; height: 4000px';
			window.scrollTo(1000, 1000);
			expect([window.scrollX, window.scrollY]).toEqual([1000, 1000]);
			expect(spot(page, 20, 20)).toBe('content');
			expect(spot(page, width + 5, 20)).toBe('scrollbar');
			expect(spot(page, 20, height + 5)).toBe('scrollbar');
			expect(spot(page, width + 5, height + 5)).toBe('content');
		});

		it.each([
			{ overflow: 'hidden', on: page },
			{ overflow: 'clip', on: page },
			{ overflow: 'hidden', on: document.body },
		])('takes the gutter of a page locked with overflow $overflow on $on.tagName for content', ({ overflow, on }) => {
			add(document.createElement('div')).style.cssText = 'width: 4000px; height: 4000px';
			on.style.overflow = overflow;
			const spots = [spot(page, width + 5, 20), spot(page, 20, height + 5)];
			on.style.overflow = '';
			expect(spots).toEqual(['content', 'content']);
		});

		it('takes no edge for a scrollbar on an axis that does not scroll', () => {
			Object.defineProperties(page, {
				scrollWidth: { value: width, configurable: true },
				scrollHeight: { value: height, configurable: true },
			});
			expect(spot(page, width + 5, 20)).toBe('content');
			expect(spot(page, 20, height + 5)).toBe('content');
			Reflect.deleteProperty(page, 'scrollWidth');
			Reflect.deleteProperty(page, 'scrollHeight');
		});
	});
});

describe('an overlay beside a scrolling element', () => {
	const CLICK: BrnOverlayPressPolicy = { mouse: 'intentional', touch: 'intentional' };
	const SLOPPY: BrnOverlayPressPolicy = { mouse: 'sloppy', touch: 'sloppy' };
	let policy: BrnOverlayPressPolicy;
	let popup: HTMLElement;
	let box: HTMLElement;
	let member: BrnOverlayMembership;
	let closedBy: string[];

	beforeEach(() => {
		closedBy = [];
		policy = SLOPPY;
		popup = document.body.appendChild(document.createElement('div'));
		box = withBars(document.body.appendChild(scroller()));
		member = TestBed.inject(BrnOverlayTree).register({
			elements: () => [popup],
			popup: () => popup,
			opener: () => null,
			origin: () => null,
			holdsFocus: () => false,
			kind: () => 'popup',
			roots: () => [],
			takesOutsidePress: () => true,
			takesEscape: () => true,
			pressPolicy: () => policy,
			watchesCloseRequests: () => false,
			onOutsidePress: (_press, cause) => {
				closedBy.push(cause.type);
			},
			onEscape: () => ({ dismissed: false, propagation: 'allowed' }),
			onFocusOut: () => undefined,
		});
	});

	afterEach(() => {
		member.leave();
		popup.remove();
		box.remove();
	});

	it('sloppy: stays open on the pointerdown of a mouse on a scrollbar and closes on one beside it', () => {
		press(box, 'pointerdown', 495, 100);
		expect(closedBy).toEqual([]);
		press(box, 'pointerdown', 350, 100);
		expect(closedBy).toEqual(['pointerdown']);
	});

	it.each([
		{ at: 495, closes: [] },
		{ at: 350, closes: ['mousedown'] },
	])('sloppy: closes on $closes for the mousedown of a tap at $at', ({ at, closes }) => {
		const point = new Touch({ identifier: 1, target: box, clientX: at, clientY: 100 });
		const init = { bubbles: true, composed: true, changedTouches: [point] };
		press(box, 'pointerdown', at, 100, { pointerType: 'touch' });
		box.dispatchEvent(new TouchEvent('touchstart', { ...init, touches: [point] }));
		box.dispatchEvent(new TouchEvent('touchend', { ...init, touches: [] }));
		press(box, 'mousedown', at, 100);
		expect(closedBy).toEqual(closes);
	});

	const upstreamTakesForScrollbar = ({ offsetX, offsetY }: MouseEvent, target: HTMLElement, page: boolean): boolean => {
		const { clientWidth, clientHeight, scrollWidth, scrollHeight, offsetWidth } = target;
		const { direction, overflowX, overflowY } = getComputedStyle(target);
		const scrolls = (overflow: string) => page || /auto|scroll/.test(overflow);
		const beside = direction === 'rtl' ? offsetX <= offsetWidth - clientWidth : offsetX > clientWidth;
		const vertical = scrolls(overflowY) && scrollHeight > clientHeight && beside;
		return vertical || (scrolls(overflowX) && scrollWidth > clientWidth && offsetY > clientHeight);
	};

	function clickAt(target: HTMLElement, x: number, y: number): boolean[] {
		const upstream: boolean[] = [];
		const read = (event: MouseEvent) => {
			upstream.push(upstreamTakesForScrollbar(event, target, target === document.documentElement));
		};
		target.addEventListener('click', read, { once: true });
		press(target, 'pointerdown', x, y);
		press(target, 'pointerup', x, y);
		press(target, 'click', x, y, { detail: 1 });
		return upstream;
	}

	it.each([
		{ name: 'the right border, 10 px past a 160 px wide content box', style: 'border: 20px solid', x: 490, y: 100 },
		{ name: 'the first pixel column in RTL, at 0 px', style: 'direction: rtl', x: 300, y: 100 },
	])(
		'recorded difference: a click on $name closes, where useDismiss.ts:463-469 of Base UI takes it for the scrollbar',
		({ style, x, y }) => {
			policy = CLICK;
			const plain = document.body.appendChild(scroller(style));
			const upstream = clickAt(plain, x, y);
			plain.remove();
			expect(upstream).toEqual([true]);
			expect(closedBy).toEqual(['click']);
		},
	);

	it('recorded difference: a click on html at 20 px closes in a page scrolled by 1000 px on both axes, where useDismiss.ts:463-469 of Base UI takes it for the scrollbar', () => {
		policy = CLICK;
		const wide = document.body.appendChild(document.createElement('div'));
		wide.style.cssText = 'width: 4000px; height: 4000px';
		window.scrollTo(1000, 1000);
		const upstream = clickAt(document.documentElement, 20, 20);
		window.scrollTo(0, 0);
		wide.remove();
		expect(upstream).toEqual([true]);
		expect(closedBy).toEqual(['click']);
	});

	it('closes on a click on the content of a scrolling element in a shadow root, 200 px from the edge of its host', () => {
		policy = CLICK;
		const host = document.body.appendChild(document.createElement('div'));
		host.style.cssText = 'position: fixed; left: 100px; top: 50px';
		const inner = withBars(host.attachShadow({ mode: 'open' }).appendChild(scroller()));
		clickAt(inner, 350, 100);
		host.remove();
		expect(closedBy).toEqual(['click']);
	});

	it.each([
		{ from: 'the content', to: 'the scrollbar', down: 350, up: 495, closes: ['click'] },
		{ from: 'the scrollbar', to: 'the content', down: 495, up: 350, closes: [] },
	])('judges a click by its press: from $from to $to it closes on $closes', ({ down, up, closes }) => {
		policy = CLICK;
		press(box, 'pointerdown', down, 100);
		press(box, 'pointerup', up, 100);
		press(box, 'click', up, 100, { detail: 1 });
		expect(closedBy).toEqual(closes);
	});

	it('closes on a click without a pointer, also while a press on a scrollbar is held', () => {
		policy = CLICK;
		press(box, 'pointerdown', 495, 100);
		press(box, 'click', 0, 0, { detail: 0 });
		expect(closedBy).toEqual(['click']);
	});
});
