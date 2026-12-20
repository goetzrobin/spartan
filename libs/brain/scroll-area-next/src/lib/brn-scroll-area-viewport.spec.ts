import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	ElementRef,
	inject,
	InjectionToken,
	signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { afterEach } from 'vitest';
import { BrnScrollAreaImports } from '../index';
import { BrnScrollArea } from './brn-scroll-area';
import { createHost, type ScrollAreaHost } from './brn-scroll-area-host.test';
import {
	byTestId,
	define,
	errorsDuring,
	machineOf,
	pointer,
	queryTestId,
	scroll,
	SCROLL_TIMEOUT,
	settle,
	waitFor,
} from './brn-scroll-area-testing.test';

const VIEWPORT_MOCK = new InjectionToken<(element: HTMLElement) => void>('VIEWPORT_MOCK');

@Directive({ selector: '[brnTestMockViewport]' })
class MockViewport {
	constructor() {
		inject(VIEWPORT_MOCK)(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
	}
}

@Component({
	imports: [BrnScrollAreaImports, MockViewport],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnScrollArea data-testid="root">
			@if (mounted()) {
				<div brnTestMockViewport brnScrollAreaViewport data-testid="viewport"></div>
			}
			<div brnScrollAreaScrollbar orientation="horizontal" keepMounted><div brnScrollAreaThumb></div></div>
		</div>
	`,
})
class MockedViewportArea {
	public readonly mounted = signal(true);
}

@Component({
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnScrollAreaViewport></div>
	`,
})
class ViewportOutsideRoot {}

function bare(h: ScrollAreaHost): void {
	h.width.set(null);
	h.height.set(null);
	h.content.set('none');
}

function styleText(): string {
	return Array.from(document.querySelectorAll('style'), (element) => element.textContent).join('');
}

describe('BrnScrollAreaViewport', () => {
	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it('only hides scrollbars with ::-webkit-scrollbar where scrollbar-width is unsupported [sa-91]', async () => {
		const { fixture } = createHost(bare);
		await settle(fixture);
		const gated = '@supports not (scrollbar-width:none){.brn-disable-scrollbar::-webkit-scrollbar{display:none}}';
		const styles = styleText();
		expect(byTestId('viewport')).toHaveClass('brn-disable-scrollbar');
		expect(styles).toContain(`.brn-disable-scrollbar{scrollbar-width:none}${gated}`);
		expect(styles.split(gated).join('')).not.toContain('::-webkit-scrollbar');
	});

	it('does not use a presentational role on the focusable viewport [sa-92]', async () => {
		const { fixture } = createHost((h) => {
			bare(h);
			h.viewportTabIndex.set(0);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		expect(viewport).not.toHaveAttribute('role', 'presentation');
		expect(viewport).toHaveAttribute('tabindex', '0');
	});

	it('handles a user scroll callback unmounting the viewport [sa-93]', async () => {
		const { fixture, host } = createHost(bare);
		await settle(fixture);
		host.viewportScrolled.set(() => {
			host.viewport.set(false);
			fixture.detectChanges();
		});
		expect(errorsDuring(() => byTestId('viewport').dispatchEvent(new Event('scroll')))).toEqual([]);
		expect(queryTestId('viewport')).toBe(null);
		const state = machineOf(fixture);
		expect(state.kind === 'destroyed' ? 'destroyed' : state.parts.viewport).toBe(null);
	});

	it('throws a descriptive error when rendered outside BrnScrollArea [sa-112]', () => {
		expect(() => TestBed.createComponent(ViewportOutsideRoot).detectChanges()).toThrow(
			'BrnScrollAreaViewport must be placed inside a brn-scroll-area element. ' +
				'It reads the scroll state and the measured layout from that element. ' +
				'Fix: wrap it in `<brn-scroll-area>` or an element with `brnScrollArea`.',
		);
	});

	it('does not throw after mount without the Web Animations API [sa-94]', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		TestBed.configureTestingModule({
			providers: [
				{ provide: VIEWPORT_MOCK, useValue: (element: HTMLElement) => define(element, { getAnimations: undefined }) },
			],
		});
		const fixture = TestBed.createComponent(MockedViewportArea);
		fixture.detectChanges();
		const root = fixture.debugElement.query(By.directive(BrnScrollArea)).injector.get(BrnScrollArea);
		const measure = vi.spyOn(root, 'measure');
		expect(errorsDuring(() => vi.runOnlyPendingTimers())).toEqual([]);
		for (let microtask = 0; microtask < 5; microtask++) await Promise.resolve();
		expect(measure).toHaveBeenCalled();
	});
});

describe('BrnScrollAreaViewport subtree animations', () => {
	afterEach(() => vi.restoreAllMocks());

	for (const [description, infinite] of [
		['no infinite animation', undefined],
		['infinite iterations', { iterations: Infinity }],
		['infinite duration', { duration: Infinity, iterations: 1 }],
	] as const) {
		it(`recomputes overflow after a subtree animation finishes with ${description} [sa-96]`, async () => {
			vi.spyOn(ResizeObserver.prototype, 'observe').mockImplementation(() => undefined);
			const metrics = { scrollWidth: 100 };
			const resolver: { resolve: () => void } = { resolve: () => undefined };
			const finished = new Promise<void>((resolve) => {
				resolver.resolve = resolve;
			});
			const getAnimations = vi.fn(() => [
				{ finished },
				...(infinite ? [{ finished: new Promise<void>(() => undefined), effect: { getTiming: () => infinite } }] : []),
			]);
			TestBed.configureTestingModule({
				providers: [
					{
						provide: VIEWPORT_MOCK,
						useValue: (node: HTMLElement) => {
							Object.defineProperties(node, {
								clientHeight: { configurable: true, value: 100 },
								clientWidth: { configurable: true, value: 100 },
								scrollHeight: { configurable: true, value: 100 },
								scrollWidth: { configurable: true, get: () => metrics.scrollWidth },
								getAnimations: { configurable: true, value: getAnimations },
							});
						},
					},
				],
			});
			const fixture = TestBed.createComponent(MockedViewportArea);
			await settle(fixture);
			const root = byTestId('root');
			await waitFor(fixture, () => expect(getAnimations).toHaveBeenCalled());
			expect(root).not.toHaveAttribute('data-has-overflow-x');
			metrics.scrollWidth = 1000;
			resolver.resolve();
			await finished;
			await waitFor(fixture, () => expect(root).toHaveAttribute('data-has-overflow-x'));
		});
	}

	it('ignores an animation finishing after its viewport unmounts [sa-97]', async () => {
		const resolver: { resolve: () => void } = { resolve: () => undefined };
		const finished = new Promise<void>((resolve) => {
			resolver.resolve = resolve;
		});
		const getAnimations = vi.fn(() => [{ finished }]);
		TestBed.configureTestingModule({
			providers: [{ provide: VIEWPORT_MOCK, useValue: (node: HTMLElement) => define(node, { getAnimations }) }],
		});
		const fixture = TestBed.createComponent(MockedViewportArea);
		await settle(fixture);
		await waitFor(fixture, () => expect(getAnimations).toHaveBeenCalled());
		fixture.componentInstance.mounted.set(false);
		fixture.detectChanges();
		expect(queryTestId('viewport')).toBe(null);
		await settle(fixture);
		const root = fixture.debugElement.query(By.directive(BrnScrollArea)).injector.get(BrnScrollArea);
		const measure = vi.spyOn(root, 'measure');
		resolver.resolve();
		await finished;
		await settle(fixture);
		expect(measure).not.toHaveBeenCalled();
	});
});

describe('BrnScrollAreaViewport data-scrolling', () => {
	afterEach(() => vi.useRealTimers());

	async function area(configure: (h: ScrollAreaHost) => void = () => undefined) {
		const { fixture } = createHost(configure);
		await settle(fixture);
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		return { fixture, viewport: byTestId('viewport'), root: byTestId('root') };
	}

	it('adds [data-scrolling] attribute when viewport is scrolled [sa-98]', async () => {
		const { fixture, viewport } = await area();
		expect(viewport).not.toHaveAttribute('data-scrolling');
		viewport.dispatchEvent(new PointerEvent('pointerenter'));
		scroll(viewport, { scrollTop: 1 });
		fixture.detectChanges();
		expect(viewport).toHaveAttribute('data-scrolling', '');
		vi.advanceTimersByTime(SCROLL_TIMEOUT);
		fixture.detectChanges();
		expect(viewport).not.toHaveAttribute('data-scrolling');
		viewport.dispatchEvent(new PointerEvent('pointerenter'));
		scroll(viewport, { scrollLeft: 1 });
		fixture.detectChanges();
		expect(viewport).toHaveAttribute('data-scrolling', '');
		vi.advanceTimersByTime(SCROLL_TIMEOUT);
		fixture.detectChanges();
		expect(viewport).not.toHaveAttribute('data-scrolling');
	});

	it('ignores data-scrolling during programmatic scroll [sa-99]', async () => {
		const { fixture, viewport } = await area((h) =>
			h.viewportStyle.set('width: 100%; height: 100%; pointer-events: none'),
		);
		scroll(viewport, { scrollTop: 1 });
		fixture.detectChanges();
		expect(viewport).not.toHaveAttribute('data-scrolling');
	});

	it('adds [data-scrolling] in touch modality even when the gesture delivers no events [sa-100]', async () => {
		const { fixture, viewport } = await area();
		pointer('pointerdown', viewport, { pointerType: 'touch' });
		vi.advanceTimersByTime(200);
		scroll(viewport, { scrollTop: 1 });
		fixture.detectChanges();
		expect(viewport).toHaveAttribute('data-scrolling', '');
		vi.advanceTimersByTime(SCROLL_TIMEOUT);
		fixture.detectChanges();
		expect(viewport).not.toHaveAttribute('data-scrolling');
	});

	it('keeps ignoring programmatic scrolls in mouse modality [sa-101]', async () => {
		const { fixture, viewport } = await area();
		pointer('pointerdown', viewport, { pointerType: 'mouse' });
		vi.advanceTimersByTime(200);
		scroll(viewport, { scrollTop: 1 });
		fixture.detectChanges();
		expect(viewport).not.toHaveAttribute('data-scrolling');
		vi.advanceTimersByTime(SCROLL_TIMEOUT);
		fixture.detectChanges();
		expect(viewport).not.toHaveAttribute('data-scrolling');
	});

	it('restores programmatic scroll suppression after modality flips back to mouse [sa-102]', async () => {
		const { fixture, viewport, root } = await area();
		pointer('pointerdown', viewport, { pointerType: 'touch' });
		scroll(viewport, { scrollTop: 1 });
		fixture.detectChanges();
		expect(viewport).toHaveAttribute('data-scrolling', '');
		vi.advanceTimersByTime(SCROLL_TIMEOUT);
		fixture.detectChanges();
		expect(viewport).not.toHaveAttribute('data-scrolling');
		pointer('pointermove', root, { pointerType: 'mouse' });
		scroll(viewport, { scrollTop: 2 });
		fixture.detectChanges();
		expect(viewport).not.toHaveAttribute('data-scrolling');
	});

	it('removes [data-scrolling] after timeout [sa-103]', async () => {
		const { fixture, viewport } = await area();
		viewport.dispatchEvent(new PointerEvent('pointerenter'));
		scroll(viewport, { scrollTop: 1 });
		fixture.detectChanges();
		expect(viewport).toHaveAttribute('data-scrolling', '');
		vi.advanceTimersByTime(SCROLL_TIMEOUT - 1);
		fixture.detectChanges();
		expect(viewport).toHaveAttribute('data-scrolling', '');
		vi.advanceTimersByTime(1);
		fixture.detectChanges();
		expect(viewport).not.toHaveAttribute('data-scrolling');
	});
});

describe('BrnScrollAreaViewport overflow data attributes', () => {
	it('applies data attributes on viewport [sa-104]', async () => {
		const { fixture } = createHost();
		await settle(fixture);
		const viewport = byTestId('viewport');
		await waitFor(fixture, () =>
			expect({
				hasOverflowX: viewport.hasAttribute('data-has-overflow-x'),
				hasOverflowY: viewport.hasAttribute('data-has-overflow-y'),
				overflowXStart: viewport.hasAttribute('data-overflow-x-start'),
				overflowXEnd: viewport.hasAttribute('data-overflow-x-end'),
				overflowYStart: viewport.hasAttribute('data-overflow-y-start'),
				overflowYEnd: viewport.hasAttribute('data-overflow-y-end'),
			}).toEqual({
				hasOverflowX: true,
				hasOverflowY: true,
				overflowXStart: false,
				overflowXEnd: true,
				overflowYStart: false,
				overflowYEnd: true,
			}),
		);
	});
});

describe('BrnScrollAreaViewport overscroll feedback', () => {
	const MAX_SCROLL = 800;

	async function overscrollArea(orientation: 'vertical' | 'horizontal', direction: 'ltr' | 'rtl' = 'ltr') {
		const { fixture } = createHost((h) => {
			h.direction.set(direction);
			h.content.set('wrapped');
			h.contentStyle.set(orientation === 'vertical' ? 'width: 100%' : 'height: 100%');
			h.contentWidth.set(orientation === 'horizontal' ? 1000 : 0);
			h.contentHeight.set(orientation === 'vertical' ? 1000 : 0);
			h.scrollbars.set([{ orientation, keepMounted: true, testId: 'scrollbar', thumbTestId: 'thumb' }]);
		});
		if (orientation === 'vertical') fixture.componentInstance.contentWidth.set(200);
		else fixture.componentInstance.contentHeight.set(200);
		await settle(fixture);
		const thumb = byTestId('thumb');
		const axis = orientation === 'vertical' ? 'height' : 'width';
		await waitFor(fixture, () => expect(thumb.getBoundingClientRect()[axis]).toBeGreaterThan(0));
		return { fixture, viewport: byTestId('viewport'), scrollbar: byTestId('scrollbar'), thumb };
	}

	function overscroll(viewport: HTMLElement, property: 'scrollTop' | 'scrollLeft', value: number): void {
		Object.defineProperty(viewport, property, { configurable: true, get: () => value });
		viewport.dispatchEvent(new Event('scroll'));
	}

	it('shrinks and pins the thumb to the start edge while overscrolling past the top [sa-105]', async () => {
		const { fixture, viewport, scrollbar, thumb } = await overscrollArea('vertical');
		const resting = thumb.getBoundingClientRect().height;
		overscroll(viewport, 'scrollTop', -50);
		await waitFor(fixture, () => expect(thumb.getBoundingClientRect().height).toBeLessThan(resting));
		expect(thumb.getBoundingClientRect().height).toBeGreaterThan(resting * 0.9);
		expect(thumb.getBoundingClientRect().top).toBeCloseTo(scrollbar.getBoundingClientRect().top, 0);
	});

	it('shrinks and pins the thumb to the end edge while overscrolling past the bottom [sa-106]', async () => {
		const { fixture, viewport, scrollbar, thumb } = await overscrollArea('vertical');
		const resting = thumb.getBoundingClientRect().height;
		overscroll(viewport, 'scrollTop', MAX_SCROLL + 50);
		await waitFor(fixture, () => expect(thumb.getBoundingClientRect().height).toBeLessThan(resting));
		expect(thumb.getBoundingClientRect().height).toBeGreaterThan(resting * 0.9);
		expect(thumb.getBoundingClientRect().bottom).toBeCloseTo(scrollbar.getBoundingClientRect().bottom, 0);
	});

	it('restores the resting thumb size once the viewport settles back into range [sa-107]', async () => {
		const { fixture, viewport, thumb } = await overscrollArea('vertical');
		const resting = thumb.getBoundingClientRect().height;
		overscroll(viewport, 'scrollTop', -50);
		await waitFor(fixture, () => expect(thumb.getBoundingClientRect().height).toBeLessThan(resting));
		overscroll(viewport, 'scrollTop', 100);
		await waitFor(fixture, () => expect(thumb.getBoundingClientRect().height).toBeCloseTo(resting, 0));
	});

	it('shrinks and pins the horizontal thumb to the inline start while overscrolling (LTR) [sa-108]', async () => {
		const { fixture, viewport, scrollbar, thumb } = await overscrollArea('horizontal');
		const resting = thumb.getBoundingClientRect().width;
		overscroll(viewport, 'scrollLeft', -50);
		await waitFor(fixture, () => expect(thumb.getBoundingClientRect().width).toBeLessThan(resting));
		expect(thumb.getBoundingClientRect().width).toBeGreaterThan(resting * 0.9);
		expect(thumb.getBoundingClientRect().left).toBeCloseTo(scrollbar.getBoundingClientRect().left, 0);
	});

	it('shrinks and pins the horizontal thumb to the inline end while overscrolling (LTR) [sa-109]', async () => {
		const { fixture, viewport, scrollbar, thumb } = await overscrollArea('horizontal');
		const resting = thumb.getBoundingClientRect().width;
		overscroll(viewport, 'scrollLeft', MAX_SCROLL + 50);
		await waitFor(fixture, () => expect(thumb.getBoundingClientRect().width).toBeLessThan(resting));
		expect(thumb.getBoundingClientRect().width).toBeGreaterThan(resting * 0.9);
		expect(thumb.getBoundingClientRect().right).toBeCloseTo(scrollbar.getBoundingClientRect().right, 0);
	});

	it('shrinks and pins the horizontal thumb to the inline start while overscrolling (RTL) [sa-110]', async () => {
		const { fixture, viewport, scrollbar, thumb } = await overscrollArea('horizontal', 'rtl');
		const resting = thumb.getBoundingClientRect().width;
		overscroll(viewport, 'scrollLeft', 50);
		await waitFor(fixture, () => expect(thumb.getBoundingClientRect().width).toBeLessThan(resting));
		expect(thumb.getBoundingClientRect().width).toBeGreaterThan(resting * 0.9);
		expect(thumb.getBoundingClientRect().right).toBeCloseTo(scrollbar.getBoundingClientRect().right, 0);
	});

	it('shrinks and pins the horizontal thumb to the inline end while overscrolling (RTL) [sa-111]', async () => {
		const { fixture, viewport, scrollbar, thumb } = await overscrollArea('horizontal', 'rtl');
		const resting = thumb.getBoundingClientRect().width;
		overscroll(viewport, 'scrollLeft', -(MAX_SCROLL + 50));
		await waitFor(fixture, () => expect(thumb.getBoundingClientRect().width).toBeLessThan(resting));
		expect(thumb.getBoundingClientRect().width).toBeGreaterThan(resting * 0.9);
		expect(thumb.getBoundingClientRect().left).toBeCloseTo(scrollbar.getBoundingClientRect().left, 0);
	});
});
