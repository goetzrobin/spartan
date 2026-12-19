import { afterEach } from 'vitest';
import { BOTH, createHost } from './brn-scroll-area-host.test';
import {
	byTestId,
	flags,
	scroll,
	SCROLL_TIMEOUT,
	SCROLLABLE_CONTENT_SIZE,
	settle,
	VIEWPORT_SIZE,
	waitFor,
} from './brn-scroll-area-testing.test';

const SCROLLBAR_WIDTH = 10;
const SCROLLBAR_HEIGHT = 10;
const OVERFLOW = [
	'data-has-overflow-x',
	'data-has-overflow-y',
	'data-overflow-x-start',
	'data-overflow-x-end',
	'data-overflow-y-start',
	'data-overflow-y-end',
];

type Callback = (entries: ResizeObserverEntry[], observer: ResizeObserver) => void;

function mockResizeObserver(): { notify(): void; restore(): void } {
	const original = window.ResizeObserver;
	const observers = new Set<{ callback: Callback; self: ResizeObserver }>();
	class Mock implements ResizeObserver {
		private readonly _entry: { callback: Callback; self: ResizeObserver };
		constructor(callback: Callback) {
			this._entry = { callback, self: this };
		}
		observe(): void {
			observers.add(this._entry);
		}
		unobserve(): void {
			return undefined;
		}
		disconnect(): void {
			observers.delete(this._entry);
		}
		takeRecords(): ResizeObserverEntry[] {
			return [];
		}
	}
	window.ResizeObserver = Mock;
	return {
		notify: () => {
			expect(observers.size).toBeGreaterThan(0);
			for (const entry of observers) entry.callback([], entry.self);
		},
		restore: () => {
			window.ResizeObserver = original;
		},
	};
}

describe('BrnScrollArea data-scrolling', () => {
	afterEach(() => vi.useRealTimers());

	it('adds [data-scrolling] attribute when viewport is scrolled [sa-16]', async () => {
		const { fixture } = createHost();
		await settle(fixture);
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		const root = byTestId('root');
		const viewport = byTestId('viewport');
		expect(root).not.toHaveAttribute('data-scrolling');

		viewport.dispatchEvent(new PointerEvent('pointerenter'));
		scroll(viewport, { scrollTop: 1 });
		fixture.detectChanges();
		expect(root).toHaveAttribute('data-scrolling', '');

		vi.advanceTimersByTime(SCROLL_TIMEOUT);
		fixture.detectChanges();
		expect(root).not.toHaveAttribute('data-scrolling');

		viewport.dispatchEvent(new PointerEvent('pointerenter'));
		scroll(viewport, { scrollLeft: 1 });
		fixture.detectChanges();
		expect(root).toHaveAttribute('data-scrolling', '');

		vi.advanceTimersByTime(SCROLL_TIMEOUT);
		fixture.detectChanges();
		expect(root).not.toHaveAttribute('data-scrolling');
	});
});

describe('BrnScrollArea sizing', () => {
	it('recomputes thumb size when becoming visible without requiring scroll [sa-17]', async () => {
		const { fixture, host } = createHost((h) => {
			h.visible.set(false);
			h.scrollbars.set([{ orientation: 'vertical', style: 'display: flex', thumbStyle: 'padding-block: 8px' }]);
		});
		await settle(fixture);
		host.visible.set(true);
		const thumb = byTestId('thumb-vertical');
		await waitFor(fixture, () => {
			expect(parseFloat(getComputedStyle(thumb).getPropertyValue('--scroll-area-thumb-height'))).toBeGreaterThan(0);
		});
	});

	it('shows scrollbars after mount compute before the first ResizeObserver measurement [sa-18]', async () => {
		const observer = mockResizeObserver();
		try {
			const { fixture } = createHost((h) => h.scrollbars.set([{ orientation: 'vertical' }]));
			await settle(fixture);
			const scrollbar = byTestId('scrollbar-vertical');
			await waitFor(fixture, () => expect(getComputedStyle(scrollbar).visibility).toBe('visible'));
			observer.notify();
			await waitFor(fixture, () => expect(getComputedStyle(scrollbar).visibility).toBe('visible'));
		} finally {
			observer.restore();
		}
	});

	it('shows keepMounted scrollbar track and thumb after mount compute [sa-19]', async () => {
		const observer = mockResizeObserver();
		try {
			const { fixture } = createHost((h) => h.scrollbars.set([{ orientation: 'vertical', keepMounted: true }]));
			await settle(fixture);
			const scrollbar = byTestId('scrollbar-vertical');
			const thumb = byTestId('thumb-vertical');
			await waitFor(fixture, () => expect(getComputedStyle(scrollbar).visibility).toBe('visible'));
			await waitFor(fixture, () => expect(getComputedStyle(thumb).visibility).toBe('visible'));
			observer.notify();
			await waitFor(fixture, () => expect(getComputedStyle(scrollbar).visibility).toBe('visible'));
			await waitFor(fixture, () => expect(getComputedStyle(thumb).visibility).toBe('visible'));
		} finally {
			observer.restore();
		}
	});

	it('recomputes corner size when content starts overflowing [sa-20]', async () => {
		const observer = mockResizeObserver();
		try {
			const { fixture, host } = createHost((h) => {
				h.contentWidth.set(VIEWPORT_SIZE / 2);
				h.contentHeight.set(VIEWPORT_SIZE / 2);
				h.scrollbars.set([
					{ orientation: 'vertical', style: 'width: 11px' },
					{ orientation: 'horizontal', style: 'height: 13px' },
				]);
				h.corner.set(true);
			});
			await settle(fixture);
			observer.notify();
			await settle(fixture);
			const corner = byTestId('corner');
			expect(corner).toHaveAttribute('hidden');
			expect(getComputedStyle(corner).display).toBe('none');

			host.contentWidth.set(SCROLLABLE_CONTENT_SIZE);
			host.contentHeight.set(SCROLLABLE_CONTENT_SIZE);
			await settle(fixture);
			observer.notify();
			await waitFor(fixture, () => expect(corner.style.width).toBe('11px'));
			await waitFor(fixture, () => expect(corner.style.height).toBe('13px'));
			expect(corner).not.toHaveAttribute('hidden');
		} finally {
			observer.restore();
		}
	});

	it('clears corner, overflow attributes, and metrics when content stops overflowing [sa-21]', async () => {
		const observer = mockResizeObserver();
		try {
			const { fixture, host } = createHost((h) => {
				h.scrollbars.set([
					{ orientation: 'vertical', keepMounted: true, style: `width: ${SCROLLBAR_WIDTH}px` },
					{ orientation: 'horizontal', keepMounted: true, style: `height: ${SCROLLBAR_HEIGHT}px` },
				]);
				h.corner.set(true);
			});
			await settle(fixture);
			const root = byTestId('root');
			const viewport = byTestId('viewport');
			const corner = byTestId('corner');
			await waitFor(fixture, () => expect(root).toHaveAttribute('data-has-overflow-x'));
			await waitFor(fixture, () => expect(root).toHaveAttribute('data-has-overflow-y'));
			expect(corner).not.toHaveAttribute('hidden');
			expect(parseFloat(viewport.style.getPropertyValue('--scroll-area-overflow-x-end'))).toBeGreaterThan(0);
			expect(parseFloat(viewport.style.getPropertyValue('--scroll-area-overflow-y-end'))).toBeGreaterThan(0);

			host.contentWidth.set(VIEWPORT_SIZE / 2);
			host.contentHeight.set(VIEWPORT_SIZE / 2);
			await settle(fixture);
			observer.notify();

			await waitFor(fixture, () => expect(root).not.toHaveAttribute('data-has-overflow-x'));
			await waitFor(fixture, () => expect(root).not.toHaveAttribute('data-has-overflow-y'));
			expect(corner).toHaveAttribute('hidden');
			expect(getComputedStyle(corner).display).toBe('none');
			expect(viewport.style.getPropertyValue('--scroll-area-overflow-x-start')).toBe('0px');
			expect(viewport.style.getPropertyValue('--scroll-area-overflow-x-end')).toBe('0px');
			expect(viewport.style.getPropertyValue('--scroll-area-overflow-y-start')).toBe('0px');
			expect(viewport.style.getPropertyValue('--scroll-area-overflow-y-end')).toBe('0px');
		} finally {
			observer.restore();
		}
	});

	it('should correctly set thumb height and width based on scrollable content [sa-22]', async () => {
		const { fixture } = createHost((h) => h.scrollbars.set(BOTH));
		await settle(fixture);
		const expected = `${(VIEWPORT_SIZE / SCROLLABLE_CONTENT_SIZE) * VIEWPORT_SIZE}px`;
		await waitFor(fixture, () => {
			expect(getComputedStyle(byTestId('thumb-vertical')).getPropertyValue('--scroll-area-thumb-height')).toBe(
				expected,
			);
		});
		await waitFor(fixture, () => {
			expect(getComputedStyle(byTestId('thumb-horizontal')).getPropertyValue('--scroll-area-thumb-width')).toBe(
				expected,
			);
		});
	});

	it('should not add padding for overlay scrollbars [sa-23]', async () => {
		const { fixture } = createHost((h) =>
			h.scrollbars.set([
				{ orientation: 'vertical', thumb: false, style: `width: ${SCROLLBAR_WIDTH}px; height: 100%` },
				{ orientation: 'horizontal', thumb: false, style: `height: ${SCROLLBAR_HEIGHT}px; width: 100%` },
			]),
		);
		await settle(fixture);
		const style = getComputedStyle(byTestId('viewport').firstElementChild as Element);
		expect(style.paddingLeft).toBe('0px');
		expect(style.paddingRight).toBe('0px');
		expect(style.paddingBottom).toBe('0px');
	});

	it('does not pad BrnScrollAreaContent for overlay scrollbars', async () => {
		const { fixture } = createHost((h) => {
			h.content.set('wrapped');
			h.scrollbars.set([
				{ orientation: 'vertical', thumb: false, style: `width: ${SCROLLBAR_WIDTH}px; height: 100%` },
				{ orientation: 'horizontal', thumb: false, style: `height: ${SCROLLBAR_HEIGHT}px; width: 100%` },
			]);
		});
		await settle(fixture);
		const style = getComputedStyle(byTestId('content'));
		expect([style.paddingLeft, style.paddingRight, style.paddingBottom]).toEqual(['0px', '0px', '0px']);
	});

	async function expectThumbs(size: number, verticalStyle: string, horizontalStyle: string, thumb = false) {
		const { fixture } = createHost((h) => {
			h.width.set(size);
			h.height.set(size);
			h.scrollbars.set(
				thumb
					? [
							{ orientation: 'vertical', thumbStyle: verticalStyle },
							{ orientation: 'horizontal', thumbStyle: horizontalStyle },
						]
					: [
							{ orientation: 'vertical', style: verticalStyle },
							{ orientation: 'horizontal', style: horizontalStyle },
						],
			);
		});
		await settle(fixture);
		return fixture;
	}

	it('accounts for scrollbar padding [sa-24]', async () => {
		const PADDING = 8;
		const fixture = await expectThumbs(VIEWPORT_SIZE, `padding-block: ${PADDING}px`, `padding-inline: ${PADDING}px`);
		const expected = `${(VIEWPORT_SIZE - PADDING * 2) * (VIEWPORT_SIZE / SCROLLABLE_CONTENT_SIZE)}px`;
		await waitFor(fixture, () => {
			expect(getComputedStyle(byTestId('thumb-vertical')).getPropertyValue('--scroll-area-thumb-height')).toBe(
				expected,
			);
			expect(getComputedStyle(byTestId('thumb-horizontal')).getPropertyValue('--scroll-area-thumb-width')).toBe(
				expected,
			);
		});
	});

	it('accounts for scrollbar margin [sa-25]', async () => {
		const margin = 11;
		const size = 390;
		const fixture = await expectThumbs(size, `margin-block: ${margin}px`, `margin-inline: ${margin}px`);
		const expected = `${(size - margin * 2) * (size / SCROLLABLE_CONTENT_SIZE)}px`;
		await waitFor(fixture, () => {
			expect(getComputedStyle(byTestId('thumb-vertical')).getPropertyValue('--scroll-area-thumb-height')).toBe(
				expected,
			);
			expect(getComputedStyle(byTestId('thumb-horizontal')).getPropertyValue('--scroll-area-thumb-width')).toBe(
				expected,
			);
		});
	});

	it('accounts for thumb margin [sa-26]', async () => {
		const MARGIN = 8;
		const fixture = await expectThumbs(VIEWPORT_SIZE, `margin-block: ${MARGIN}px`, `margin-inline: ${MARGIN}px`, true);
		const expected = `${(VIEWPORT_SIZE - MARGIN * 2) * (VIEWPORT_SIZE / SCROLLABLE_CONTENT_SIZE)}px`;
		await waitFor(fixture, () => {
			expect(getComputedStyle(byTestId('thumb-vertical')).getPropertyValue('--scroll-area-thumb-height')).toBe(
				expected,
			);
			expect(getComputedStyle(byTestId('thumb-horizontal')).getPropertyValue('--scroll-area-thumb-width')).toBe(
				expected,
			);
		});
	});
});

describe('BrnScrollArea overflow data attributes', () => {
	it('recomputes horizontal overflow edges when direction changes [sa-27]', async () => {
		const { fixture, host } = createHost((h) => {
			h.contentHeight.set(VIEWPORT_SIZE);
			h.scrollbars.set([{ orientation: 'horizontal' }]);
		});
		await settle(fixture);
		const root = byTestId('root');
		const viewport = byTestId('viewport');
		await waitFor(fixture, () => expect(root).toHaveAttribute('data-has-overflow-x'));
		const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;
		scroll(viewport, { scrollLeft: maxScrollLeft / 2 });
		const xEdges = ['data-overflow-x-start', 'data-overflow-x-end'];
		await waitFor(fixture, () =>
			expect(flags(root, xEdges)).toEqual({ 'data-overflow-x-start': true, 'data-overflow-x-end': true }),
		);

		host.direction.set('rtl');
		await settle(fixture);
		viewport.scrollLeft = -maxScrollLeft;
		await waitFor(fixture, () =>
			expect(flags(root, xEdges)).toEqual({ 'data-overflow-x-start': true, 'data-overflow-x-end': false }),
		);
	});

	it('measures content mounted after the viewport initial measurement [sa-28]', async () => {
		const { fixture, host } = createHost((h) => {
			h.content.set('none');
			h.scrollbars.set([{ orientation: 'vertical' }]);
		});
		await settle(fixture);
		const root = byTestId('root');
		const viewport = byTestId('viewport');
		await waitFor(fixture, () => expect(root).not.toHaveAttribute('data-has-overflow-y'));
		expect(viewport).toHaveAttribute('tabindex', '-1');

		host.content.set('wrapped');
		await waitFor(fixture, () => expect(root).toHaveAttribute('data-has-overflow-x'));
		await waitFor(fixture, () => expect(root).toHaveAttribute('data-has-overflow-y'));
		await waitFor(fixture, () => expect(viewport).toHaveAttribute('tabindex', '0'));
	});

	it('applies data attributes on root, viewport and scrollbars based on overflow and edges [sa-29]', async () => {
		const { fixture } = createHost((h) => {
			h.content.set('wrapped');
			h.scrollbars.set(BOTH);
		});
		await settle(fixture);
		const root = byTestId('root');
		const viewport = byTestId('viewport');
		const content = byTestId('content');
		const vertical = byTestId('scrollbar-vertical');
		const horizontal = byTestId('scrollbar-horizontal');
		const atStart = {
			'data-has-overflow-x': true,
			'data-has-overflow-y': true,
			'data-overflow-x-start': false,
			'data-overflow-x-end': true,
			'data-overflow-y-start': false,
			'data-overflow-y-end': true,
		};
		const yNames = ['data-has-overflow-y', 'data-overflow-y-start', 'data-overflow-y-end'];
		const xNames = ['data-has-overflow-x', 'data-overflow-x-start', 'data-overflow-x-end'];
		await waitFor(fixture, () =>
			expect({
				root: flags(root, OVERFLOW),
				viewport: flags(viewport, OVERFLOW),
				content: flags(content, OVERFLOW),
				vScrollbar: flags(vertical, yNames),
				hScrollbar: flags(horizontal, xNames),
			}).toEqual({
				root: atStart,
				viewport: atStart,
				content: atStart,
				vScrollbar: { 'data-has-overflow-y': true, 'data-overflow-y-start': false, 'data-overflow-y-end': true },
				hScrollbar: { 'data-has-overflow-x': true, 'data-overflow-x-start': false, 'data-overflow-x-end': true },
			}),
		);

		scroll(viewport, {
			scrollTop: (viewport.scrollHeight - viewport.clientHeight) / 2,
			scrollLeft: (viewport.scrollWidth - viewport.clientWidth) / 2,
		});
		fixture.detectChanges();
		for (const element of [root, viewport, content]) {
			expect(element).toHaveAttribute('data-overflow-y-start');
			expect(element).toHaveAttribute('data-overflow-y-end');
			expect(element).toHaveAttribute('data-overflow-x-start');
			expect(element).toHaveAttribute('data-overflow-x-end');
		}
		expect(vertical).toHaveAttribute('data-overflow-y-start');
		expect(vertical).toHaveAttribute('data-overflow-y-end');
		expect(horizontal).toHaveAttribute('data-overflow-x-start');
		expect(horizontal).toHaveAttribute('data-overflow-x-end');

		scroll(viewport, {
			scrollTop: viewport.scrollHeight - viewport.clientHeight,
			scrollLeft: viewport.scrollWidth - viewport.clientWidth,
		});
		fixture.detectChanges();
		for (const element of [root, viewport, content]) {
			expect(element).toHaveAttribute('data-overflow-y-start');
			expect(element).not.toHaveAttribute('data-overflow-y-end');
			expect(element).toHaveAttribute('data-overflow-x-start');
			expect(element).not.toHaveAttribute('data-overflow-x-end');
		}
		expect(vertical).toHaveAttribute('data-overflow-y-start');
		expect(vertical).not.toHaveAttribute('data-overflow-y-end');
		expect(horizontal).toHaveAttribute('data-overflow-x-start');
		expect(horizontal).not.toHaveAttribute('data-overflow-x-end');
	});

	it('treats near-edge scroll offsets as fully scrolled [sa-30]', async () => {
		const { fixture } = createHost((h) => {
			h.content.set('wrapped');
			h.scrollbars.set(BOTH);
		});
		await settle(fixture);
		const root = byTestId('root');
		const viewport = byTestId('viewport');
		scroll(viewport, {
			scrollTop: viewport.scrollHeight - viewport.clientHeight - 0.5,
			scrollLeft: viewport.scrollWidth - viewport.clientWidth - 0.5,
		});
		fixture.detectChanges();
		expect(root).toHaveAttribute('data-overflow-y-start');
		expect(root).not.toHaveAttribute('data-overflow-y-end');
		expect(root).toHaveAttribute('data-overflow-x-start');
		expect(root).not.toHaveAttribute('data-overflow-x-end');
	});

	it('respects overflowEdgeThreshold and exposes scroll metrics [sa-31]', async () => {
		const { fixture } = createHost((h) => {
			h.threshold.set({ xStart: 20, yStart: 5 });
			h.content.set('wrapped');
			h.scrollbars.set(BOTH);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		scroll(viewport, { scrollLeft: 15, scrollTop: 7 });
		await waitFor(fixture, () => expect(viewport).not.toHaveAttribute('data-overflow-x-start'));
		expect(viewport).toHaveAttribute('data-overflow-y-start');

		scroll(viewport, { scrollLeft: 35, scrollTop: 7 });
		await waitFor(fixture, () => expect(viewport).toHaveAttribute('data-overflow-x-start'));
		expect(viewport.style.getPropertyValue('--scroll-area-overflow-x-start')).toBe('35px');
		const horizontalEnd = viewport.style.getPropertyValue('--scroll-area-overflow-x-end');
		expect(parseFloat(horizontalEnd)).toBeGreaterThan(0);
	});

	it('applies numeric overflowEdgeThreshold to every edge [sa-32]', async () => {
		const { fixture } = createHost((h) => {
			h.threshold.set(20);
			h.content.set('wrapped');
			h.scrollbars.set(BOTH);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		await waitFor(fixture, () => expect(viewport).toHaveAttribute('data-has-overflow-x'));

		scroll(viewport, { scrollLeft: 15, scrollTop: 15 });
		fixture.detectChanges();
		expect(viewport).not.toHaveAttribute('data-overflow-x-start');
		expect(viewport).not.toHaveAttribute('data-overflow-y-start');
		expect(viewport).toHaveAttribute('data-overflow-x-end');
		expect(viewport).toHaveAttribute('data-overflow-y-end');

		scroll(viewport, {
			scrollLeft: viewport.scrollWidth - viewport.clientWidth - 15,
			scrollTop: viewport.scrollHeight - viewport.clientHeight - 15,
		});
		fixture.detectChanges();
		expect(viewport).toHaveAttribute('data-overflow-x-start');
		expect(viewport).toHaveAttribute('data-overflow-y-start');
		expect(viewport).not.toHaveAttribute('data-overflow-x-end');
		expect(viewport).not.toHaveAttribute('data-overflow-y-end');
	});

	it('recomputes overflow edges when overflowEdgeThreshold changes [sa-33]', async () => {
		const { fixture, host } = createHost((h) => {
			h.threshold.set({ yStart: 5 });
			h.content.set('wrapped');
			h.scrollbars.set([{ orientation: 'vertical' }]);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		scroll(viewport, { scrollTop: 10 });
		await waitFor(fixture, () => expect(viewport).toHaveAttribute('data-overflow-y-start'));

		host.threshold.set({ yStart: 20 });
		await waitFor(fixture, () => expect(viewport).not.toHaveAttribute('data-overflow-y-start'));
	});

	it('does not add state attributes when content does not overflow [sa-34]', async () => {
		const { fixture } = createHost((h) => {
			h.content.set('wrapped');
			h.contentWidth.set(VIEWPORT_SIZE / 2);
			h.contentHeight.set(VIEWPORT_SIZE / 2);
			h.scrollbars.set([
				{ orientation: 'vertical', keepMounted: true },
				{ orientation: 'horizontal', keepMounted: true },
			]);
		});
		await settle(fixture);
		for (const id of ['root', 'viewport', 'content']) {
			expect(flags(byTestId(id), OVERFLOW)).toEqual(Object.fromEntries(OVERFLOW.map((name) => [name, false])));
		}
		const vertical = byTestId('scrollbar-vertical');
		const horizontal = byTestId('scrollbar-horizontal');
		expect(vertical).not.toHaveAttribute('data-overflow-y-start');
		expect(vertical).not.toHaveAttribute('data-overflow-y-end');
		expect(horizontal).not.toHaveAttribute('data-overflow-x-start');
		expect(horizontal).not.toHaveAttribute('data-overflow-x-end');
	});

	it('correctly handles RTL [sa-35]', async () => {
		const { fixture } = createHost((h) => {
			h.direction.set('rtl');
			h.contentHeight.set(200);
			h.scrollbars.set([{ orientation: 'horizontal' }]);
		});
		await settle(fixture);
		const root = byTestId('root');
		const viewport = byTestId('viewport');
		const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;
		scroll(viewport, { scrollLeft: 0 });
		await waitFor(fixture, () => expect(root).toHaveAttribute('data-has-overflow-x'));
		expect(root).not.toHaveAttribute('data-overflow-x-start');
		expect(root).toHaveAttribute('data-overflow-x-end');

		scroll(viewport, { scrollLeft: -maxScrollLeft / 2 });
		await waitFor(fixture, () => expect(root).toHaveAttribute('data-overflow-x-start'));
		expect(root).toHaveAttribute('data-overflow-x-end');

		scroll(viewport, { scrollLeft: -maxScrollLeft });
		await waitFor(fixture, () => expect(root).toHaveAttribute('data-overflow-x-start'));
		expect(root).not.toHaveAttribute('data-overflow-x-end');
	});
});
