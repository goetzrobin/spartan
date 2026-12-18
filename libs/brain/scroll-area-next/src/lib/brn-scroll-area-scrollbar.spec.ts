import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach } from 'vitest';
import { BrnScrollAreaImports } from '../index';
import { BOTH, createHost, type ScrollAreaHost } from './brn-scroll-area-host.test';
import {
	SCROLL_TIMEOUT,
	byTestId,
	define,
	machineOf,
	pointer,
	scroll,
	settle,
	waitFor,
	wheel,
} from './brn-scroll-area-testing.test';

@Component({
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnScrollArea>
			<div brnScrollAreaScrollbar keepMounted data-testid="scrollbar" [attr.aria-hidden]="null"></div>
		</div>
	`,
})
class AriaHiddenOverride {}

function bare(h: ScrollAreaHost): void {
	h.width.set(null);
	h.height.set(null);
	h.content.set('none');
}

describe('BrnScrollAreaScrollbar', () => {
	afterEach(() => vi.useRealTimers());

	it('is hidden from the accessibility tree by default [sa-38]', async () => {
		const { fixture } = createHost((h) => {
			bare(h);
			h.viewport.set(false);
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, thumb: false, testId: 'scrollbar' }]);
		});
		await settle(fixture);
		expect(byTestId('scrollbar')).toHaveAttribute('aria-hidden', 'true');
	});

	it('allows overriding aria-hidden [sa-39]', async () => {
		const fixture = TestBed.createComponent(AriaHiddenOverride);
		await settle(fixture);
		expect(byTestId('scrollbar')).not.toHaveAttribute('aria-hidden');
	});

	it('sets the orientation data attribute [sa-40]', async () => {
		const { fixture } = createHost((h) => {
			bare(h);
			h.viewport.set(false);
			h.scrollbars.set([{ orientation: 'horizontal', keepMounted: true, thumb: false, testId: 'scrollbar' }]);
		});
		await settle(fixture);
		expect(byTestId('scrollbar')).toHaveAttribute('data-orientation', 'horizontal');
	});

	it('adds [data-scrolling] attribute when viewport is scrolled in the correct direction [sa-42]', async () => {
		const { fixture } = createHost((h) => {
			h.scrollbars.set([
				{ orientation: 'vertical', keepMounted: true, thumb: false, testId: 'vertical' },
				{ orientation: 'horizontal', keepMounted: true, thumb: false, testId: 'horizontal' },
			]);
			h.corner.set(true);
		});
		await settle(fixture);
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		const vertical = byTestId('vertical');
		const horizontal = byTestId('horizontal');
		const viewport = byTestId('viewport');
		expect(vertical).not.toHaveAttribute('data-scrolling');
		expect(horizontal).not.toHaveAttribute('data-scrolling');

		viewport.dispatchEvent(new PointerEvent('pointerenter'));
		scroll(viewport, { scrollTop: 1 });
		fixture.detectChanges();
		expect(vertical).toHaveAttribute('data-scrolling', '');
		expect(horizontal).not.toHaveAttribute('data-scrolling');

		vi.advanceTimersByTime(SCROLL_TIMEOUT - 1);
		fixture.detectChanges();
		expect(vertical).toHaveAttribute('data-scrolling', '');
		expect(horizontal).not.toHaveAttribute('data-scrolling');

		viewport.dispatchEvent(new PointerEvent('pointerenter'));
		scroll(viewport, { scrollLeft: 1 });
		vi.advanceTimersByTime(1);
		fixture.detectChanges();
		expect(vertical).not.toHaveAttribute('data-scrolling');
		expect(horizontal).toHaveAttribute('data-scrolling');

		vi.advanceTimersByTime(SCROLL_TIMEOUT - 2);
		fixture.detectChanges();
		expect(vertical).not.toHaveAttribute('data-scrolling');
		expect(horizontal).toHaveAttribute('data-scrolling');

		vi.advanceTimersByTime(1);
		fixture.detectChanges();
		expect(vertical).not.toHaveAttribute('data-scrolling');
		expect(horizontal).not.toHaveAttribute('data-scrolling');
	});

	it('detects a viewport that is already hovered on mount [sa-43]', async () => {
		const original = Element.prototype.matches;
		const spy = vi.spyOn(Element.prototype, 'matches').mockImplementation(function matches(
			this: Element,
			selector: string,
		) {
			if (selector === ':hover' && (this as HTMLElement).dataset['testid'] === 'viewport') return true;
			return original.call(this, selector);
		});
		try {
			const { fixture } = createHost((h) => {
				bare(h);
				h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, thumb: false, testId: 'scrollbar' }]);
			});
			await settle(fixture);
			await waitFor(fixture, () => expect(byTestId('scrollbar')).toHaveAttribute('data-hovering'));
		} finally {
			spy.mockRestore();
		}
	});

	it('does not enter hover state for touch pointers [sa-44]', async () => {
		const { fixture } = createHost((h) => {
			bare(h);
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, thumb: false, testId: 'scrollbar' }]);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		pointer('pointerenter', byTestId('root'), { pointerType: 'touch' });
		pointer('pointermove', viewport, { pointerType: 'touch' });
		fixture.detectChanges();
		expect(byTestId('scrollbar')).not.toHaveAttribute('data-hovering');
	});
});

describe('BrnScrollAreaScrollbar track pointer down', () => {
	async function scrollableTrack(thumb: boolean) {
		const { fixture } = createHost((h) => {
			h.viewportStyle.set('width: 100%; height: 100%; scroll-snap-type: y mandatory');
			h.content.set('snap-rows');
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, thumb, testId: 'scrollbar' }]);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		const scrollbar = byTestId('scrollbar');
		await waitFor(fixture, () => expect(scrollbar).toHaveAttribute('data-has-overflow-y'));
		expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight);
		const rect = scrollbar.getBoundingClientRect();
		return { fixture, viewport, scrollbar, clientY: rect.top + rect.height * 0.75 };
	}

	it('ignores non-primary pointer presses [sa-46]', async () => {
		const { viewport, scrollbar, clientY } = await scrollableTrack(true);
		pointer('pointerdown', scrollbar, { button: 2, clientY, pointerId: 1 });
		expect(viewport.scrollTop).toBe(0);
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
	});

	it('handles a track press when no viewport is mounted [sa-47]', async () => {
		const { fixture } = createHost((h) => {
			bare(h);
			h.viewport.set(false);
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, testId: 'scrollbar', thumbTestId: 'thumb' }]);
		});
		await settle(fixture);
		const scrollbar = byTestId('scrollbar');
		const setPointerCapture = vi.fn();
		define(byTestId('thumb'), { setPointerCapture });
		pointer('pointerdown', scrollbar, { button: 0, clientY: 100, pointerId: 1 });
		fixture.detectChanges();
		expect(scrollbar).not.toHaveAttribute('data-scrolling');
		expect(machineOf(fixture).kind).toBe('idle');
		expect(setPointerCapture).not.toHaveBeenCalled();
	});

	it('does not start a track gesture without a thumb [sa-48]', async () => {
		const { viewport, scrollbar, clientY } = await scrollableTrack(false);
		pointer('pointerdown', scrollbar, { button: 0, clientY, pointerId: 1 });
		expect(viewport.scrollTop).toBe(0);
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
	});

	async function mockedTrack(thumbExtras: Record<string, unknown>) {
		const { fixture } = createHost((h) =>
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, testId: 'vertical', thumbTestId: 'thumb' }]),
		);
		await settle(fixture);
		const viewport = byTestId('viewport');
		const scrollbar = byTestId('vertical');
		const thumb = byTestId('thumb');
		define(viewport, { clientHeight: 200, scrollHeight: 1000, scrollTop: 0 });
		define(scrollbar, { offsetHeight: 200, getBoundingClientRect: () => ({ top: 0 }) });
		define(thumb, { offsetHeight: 40, ...thumbExtras });
		return { fixture, viewport, scrollbar, thumb };
	}

	it('ignores thumb clicks when the native path differs from the synthetic target [sa-49]', async () => {
		const { viewport, scrollbar, thumb } = await mockedTrack({});
		const event = new MouseEvent('pointerdown', { bubbles: true, button: 0, clientY: 160 });
		Object.defineProperty(event, 'composedPath', { configurable: true, value: () => [thumb, scrollbar] });
		scrollbar.dispatchEvent(event);
		expect(viewport.scrollTop).toBe(0);
	});

	it('marks the scroll area as scrolling when pressing the track [sa-50]', async () => {
		const { fixture, viewport, scrollbar } = await mockedTrack({ setPointerCapture: () => undefined });
		pointer('pointerdown', scrollbar, { button: 0, clientY: 160, pointerId: 1 });
		expect(viewport.scrollTop).not.toBe(0);
		await waitFor(fixture, () => expect(scrollbar).toHaveAttribute('data-scrolling'));
	});

	it('clears track drag state on pointer cancel [sa-51]', async () => {
		const { viewport, scrollbar, thumb } = await mockedTrack({
			setPointerCapture: () => undefined,
			hasPointerCapture: () => false,
		});
		pointer('pointerdown', scrollbar, { button: 0, clientY: 160, pointerId: 1 });
		const afterPress = viewport.scrollTop;
		pointer('pointercancel', scrollbar, { pointerId: 1 });
		pointer('pointermove', thumb, { clientY: 180, pointerId: 1, buttons: 1 });
		expect(viewport.scrollTop).toBe(afterPress);
	});
});

describe('BrnScrollAreaScrollbar track mouse down', () => {
	async function withThumb() {
		const { fixture } = createHost((h) => {
			bare(h);
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, testId: 'scrollbar', thumbTestId: 'thumb' }]);
		});
		await settle(fixture);
	}

	for (const { name, button } of [
		{ name: 'primary', button: 0 },
		{ name: 'middle', button: 1 },
		{ name: 'secondary', button: 2 },
	]) {
		it(`cancels a ${name} press on the track so focus stays on the active element [sa-52]`, async () => {
			await withThumb();
			const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button });
			byTestId('scrollbar').dispatchEvent(event);
			expect(event.defaultPrevented).toBe(true);
		});
	}

	it('cancels the press on the thumb so focus stays on the active element [sa-53]', async () => {
		await withThumb();
		const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
		byTestId('thumb').dispatchEvent(event);
		expect(event.defaultPrevented).toBe(true);
	});
});

describe('BrnScrollAreaScrollbar track click by axis', () => {
	async function axisTrack(orientation: 'horizontal' | 'vertical', direction: 'ltr' | 'rtl') {
		const { fixture } = createHost((h) => {
			h.direction.set(direction);
			h.scrollbars.set([{ orientation, keepMounted: true, testId: 'scrollbar', thumbTestId: 'thumb' }]);
		});
		await settle(fixture);
		const thumb = byTestId('thumb');
		await waitFor(fixture, () => expect(thumb.offsetWidth + thumb.offsetHeight).toBeGreaterThan(0));
		return { viewport: byTestId('viewport'), scrollbar: byTestId('scrollbar') };
	}

	it('scrolls down when clicking below the thumb on a vertical track [sa-54]', async () => {
		const { viewport, scrollbar } = await axisTrack('vertical', 'ltr');
		const rect = scrollbar.getBoundingClientRect();
		pointer('pointerdown', scrollbar, { clientX: rect.left + rect.width / 2, clientY: rect.bottom - 5 });
		expect(viewport.scrollTop).toBeGreaterThan(0);
	});

	it('scrolls right when clicking the end of a horizontal LTR track [sa-55]', async () => {
		const { viewport, scrollbar } = await axisTrack('horizontal', 'ltr');
		const rect = scrollbar.getBoundingClientRect();
		pointer('pointerdown', scrollbar, { clientX: rect.right - 5, clientY: rect.top + rect.height / 2 });
		expect(viewport.scrollLeft).toBeGreaterThan(0);
	});

	it('scrolls into the negative RTL range when clicking a horizontal RTL track [sa-56]', async () => {
		const { viewport, scrollbar } = await axisTrack('horizontal', 'rtl');
		const rect = scrollbar.getBoundingClientRect();
		pointer('pointerdown', scrollbar, { clientX: rect.left + 5, clientY: rect.top + rect.height / 2 });
		expect(viewport.scrollLeft).toBeLessThan(0);
	});
});

describe('BrnScrollAreaScrollbar scroll snap on track press', () => {
	it('does not snap the initial jump-to-click position [sa-57]', async () => {
		const { fixture } = createHost((h) => {
			h.width.set(400);
			h.viewportStyle.set('width: 100%; height: 100%; scroll-snap-type: x mandatory');
			h.content.set('snap-items');
			h.scrollbars.set([{ orientation: 'horizontal', keepMounted: true, testId: 'scrollbar', thumbTestId: 'thumb' }]);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		const scrollbar = byTestId('scrollbar');
		const thumb = byTestId('thumb');
		await waitFor(fixture, () => expect(thumb.offsetWidth).toBeGreaterThan(0));

		const targetScroll = 900;
		const maxScroll = viewport.scrollWidth - viewport.clientWidth;
		const maxThumbOffset = scrollbar.offsetWidth - thumb.offsetWidth;
		const rect = scrollbar.getBoundingClientRect();
		const clickX = rect.left + (targetScroll / maxScroll) * maxThumbOffset + thumb.offsetWidth / 2;
		pointer('pointerdown', scrollbar, { clientX: clickX, clientY: rect.top + rect.height / 2, pointerId: 1 });
		expect(Math.abs(viewport.scrollLeft - targetScroll)).toBeLessThanOrEqual(1);

		pointer('pointerup', scrollbar, { pointerId: 1 });
		await waitFor(fixture, () => expect(viewport.scrollLeft % 200).toBe(0));
	});
});

describe('BrnScrollAreaScrollbar non-positive thumb offset', () => {
	async function shortTrack(trackHeight: number) {
		const { fixture } = createHost((h) =>
			h.scrollbars.set([
				{
					orientation: 'vertical',
					keepMounted: true,
					testId: 'vertical',
					thumbTestId: 'thumb',
					style: `height: ${trackHeight}px; bottom: auto; width: 12px`,
				},
			]),
		);
		await settle(fixture);
		const thumb = byTestId('thumb');
		await waitFor(fixture, () => expect(thumb.offsetHeight).toBeGreaterThan(0));
		return { viewport: byTestId('viewport'), scrollbar: byTestId('vertical'), thumb };
	}

	it('does not jump the scroll when dragging a thumb that fills the track [sa-58]', async () => {
		const { viewport, thumb } = await shortTrack(16);
		viewport.scrollTop = 400;
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('pointermove', thumb, { clientY: 5, pointerId: 1, buttons: 1 });
		expect(viewport.scrollTop).toBe(400);
	});

	it('does not jump the scroll when dragging a thumb taller than the track [sa-59]', async () => {
		const { viewport, thumb } = await shortTrack(10);
		viewport.scrollTop = 400;
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('pointermove', thumb, { clientY: 5, pointerId: 1, buttons: 1 });
		expect(viewport.scrollTop).toBe(400);
	});

	it('does not jump the scroll when clicking a track whose thumb fills the track [sa-60]', async () => {
		const { viewport, scrollbar } = await shortTrack(16);
		viewport.scrollTop = 400;
		pointer('pointerdown', scrollbar, { clientY: 5, pointerId: 1 });
		expect(viewport.scrollTop).toBe(400);
	});

	it('does not jump the scroll when clicking a track whose thumb is taller than the track [sa-61]', async () => {
		const { viewport, scrollbar } = await shortTrack(10);
		viewport.scrollTop = 400;
		pointer('pointerdown', scrollbar, { clientY: 5, pointerId: 1 });
		expect(viewport.scrollTop).toBe(400);
	});
});

describe('BrnScrollAreaScrollbar wheel', () => {
	async function wheelTest(
		options: {
			direction?: 'ltr' | 'rtl';
			orientation?: 'horizontal' | 'vertical';
			scrollLeft?: number;
			scrollTop?: number;
		} = {},
	) {
		const { direction = 'ltr', orientation = 'horizontal', scrollLeft = 0, scrollTop = 0 } = options;
		const { fixture } = createHost((h) => {
			h.direction.set(direction);
			h.scrollbars.set([{ orientation, keepMounted: true, thumb: false, testId: 'scrollbar' }]);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		define(viewport, {
			clientHeight: 200,
			clientWidth: 200,
			scrollHeight: 1000,
			scrollWidth: 1000,
			scrollLeft,
			scrollTop,
		});
		return { fixture, viewport, scrollbar: byTestId('scrollbar') };
	}

	it('allows horizontal scrolling away from the RTL start edge [sa-62]', async () => {
		const { viewport, scrollbar } = await wheelTest({ direction: 'rtl' });
		wheel(scrollbar, { deltaX: -50 });
		expect(viewport.scrollLeft).toBe(-50);
	});

	it('clamps horizontal LTR wheel scrolling at both edges [sa-63]', async () => {
		const { viewport, scrollbar } = await wheelTest({ direction: 'ltr' });
		wheel(scrollbar, { deltaX: -50 });
		expect(viewport.scrollLeft).toBe(0);
		viewport.scrollLeft = 790;
		wheel(scrollbar, { deltaX: 50 });
		expect(viewport.scrollLeft).toBe(800);
		wheel(scrollbar, { deltaX: 50 });
		expect(viewport.scrollLeft).toBe(800);
	});

	it('clamps horizontal RTL wheel scrolling at both edges [sa-64]', async () => {
		const { viewport, scrollbar } = await wheelTest({ direction: 'rtl' });
		wheel(scrollbar, { deltaX: 50 });
		expect(viewport.scrollLeft).toBe(0);
		viewport.scrollLeft = -100;
		wheel(scrollbar, { deltaX: 50 });
		expect(viewport.scrollLeft).toBe(-50);
		viewport.scrollLeft = -790;
		wheel(scrollbar, { deltaX: -50 });
		expect(viewport.scrollLeft).toBe(-800);
		wheel(scrollbar, { deltaX: -50 });
		expect(viewport.scrollLeft).toBe(-800);
		viewport.scrollLeft = -10;
		wheel(scrollbar, { deltaX: 50 });
		expect(viewport.scrollLeft).toBe(0);
	});

	it('clamps vertical wheel scrolling at both edges [sa-65]', async () => {
		const { viewport, scrollbar } = await wheelTest({ orientation: 'vertical' });
		wheel(scrollbar, { deltaY: -50 });
		expect(viewport.scrollTop).toBe(0);
		viewport.scrollTop = 790;
		wheel(scrollbar, { deltaY: 50 });
		expect(viewport.scrollTop).toBe(800);
		wheel(scrollbar, { deltaY: 50 });
		expect(viewport.scrollTop).toBe(800);
	});

	it('preventDefaults only when it consumes the scroll, allowing chaining at edges [sa-66]', async () => {
		const { viewport, scrollbar } = await wheelTest({ orientation: 'vertical' });
		viewport.scrollTop = 400;
		expect(wheel(scrollbar, { deltaY: 50 })).toBe(false);
		viewport.scrollTop = 800;
		expect(wheel(scrollbar, { deltaY: 50 })).toBe(true);
		viewport.scrollTop = 0;
		expect(wheel(scrollbar, { deltaY: -50 })).toBe(true);
	});

	it('ignores zero-delta wheel events [sa-67]', async () => {
		const { fixture, viewport, scrollbar } = await wheelTest({ orientation: 'vertical', scrollTop: 400 });
		expect(wheel(scrollbar, { deltaY: 0 })).toBe(true);
		fixture.detectChanges();
		expect(viewport.scrollTop).toBe(400);
		expect(scrollbar).not.toHaveAttribute('data-scrolling');
	});

	it('does not intercept browser zoom gestures [sa-68]', async () => {
		const { fixture, viewport, scrollbar } = await wheelTest({ orientation: 'vertical', scrollTop: 400 });
		expect(wheel(scrollbar, { ctrlKey: true, deltaY: 50 })).toBe(true);
		fixture.detectChanges();
		expect(viewport.scrollTop).toBe(400);
		expect(scrollbar).not.toHaveAttribute('data-scrolling');
	});

	it('marks the scroll area as scrolling when wheeling over the scrollbar [sa-69]', async () => {
		const { fixture, scrollbar } = await wheelTest({ orientation: 'vertical' });
		wheel(scrollbar, { deltaY: 50 });
		await waitFor(fixture, () => expect(scrollbar).toHaveAttribute('data-scrolling'));
	});

	it('marks the scroll area as scrolling when wheeling over the horizontal scrollbar [sa-70]', async () => {
		const { fixture, scrollbar } = await wheelTest({ orientation: 'horizontal' });
		wheel(scrollbar, { deltaX: 50 });
		await waitFor(fixture, () => expect(scrollbar).toHaveAttribute('data-scrolling'));
	});

	it('does not mark the scroll area as scrolling when chaining at an edge [sa-71]', async () => {
		const { fixture, viewport, scrollbar } = await wheelTest({ orientation: 'vertical' });
		viewport.scrollTop = 800;
		wheel(scrollbar, { deltaY: 50 });
		fixture.detectChanges();
		expect(scrollbar).not.toHaveAttribute('data-scrolling');
	});

	it('registers after the horizontal scrollbar becomes visible [sa-72]', async () => {
		const { fixture } = createHost((h) => {
			h.direction.set('rtl');
			h.contentHeight.set(200);
			h.scrollbars.set([{ orientation: 'horizontal', testId: 'horizontal' }]);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		const horizontal = byTestId('horizontal');
		await waitFor(fixture, () => expect(horizontal).toHaveAttribute('data-has-overflow-x'));
		wheel(horizontal, { deltaX: -50 });
		expect(viewport.scrollLeft).toBe(-50);
	});
});

describe('BrnScrollAreaScrollbar data overflow attributes', () => {
	it('applies data attributes on vertical and horizontal scrollbars [sa-73]', async () => {
		const { fixture } = createHost((h) => h.scrollbars.set(BOTH));
		await settle(fixture);
		const viewport = byTestId('viewport');
		const vertical = byTestId('scrollbar-vertical');
		const horizontal = byTestId('scrollbar-horizontal');
		await waitFor(fixture, () =>
			expect({
				vHasOverflowY: vertical.hasAttribute('data-has-overflow-y'),
				vOverflowYStart: vertical.hasAttribute('data-overflow-y-start'),
				vOverflowYEnd: vertical.hasAttribute('data-overflow-y-end'),
				hHasOverflowX: horizontal.hasAttribute('data-has-overflow-x'),
				hOverflowXStart: horizontal.hasAttribute('data-overflow-x-start'),
				hOverflowXEnd: horizontal.hasAttribute('data-overflow-x-end'),
			}).toEqual({
				vHasOverflowY: true,
				vOverflowYStart: false,
				vOverflowYEnd: true,
				hHasOverflowX: true,
				hOverflowXStart: false,
				hOverflowXEnd: true,
			}),
		);
		scroll(viewport, {
			scrollTop: (viewport.scrollHeight - viewport.clientHeight) / 2,
			scrollLeft: (viewport.scrollWidth - viewport.clientWidth) / 2,
		});
		fixture.detectChanges();
		expect(vertical).toHaveAttribute('data-overflow-y-start');
		expect(vertical).toHaveAttribute('data-overflow-y-end');
		expect(horizontal).toHaveAttribute('data-overflow-x-start');
		expect(horizontal).toHaveAttribute('data-overflow-x-end');
	});
});

describe('BrnScrollAreaScrollbar hover visibility', () => {
	it('lets a stylesheet show a scrollbar only while data-hovering is set', async () => {
		const style = document.createElement('style');
		style.textContent = '[data-testid="scrollbar"]{opacity:0}[data-testid="scrollbar"][data-hovering]{opacity:1}';
		document.head.append(style);
		try {
			const { fixture } = createHost((h) => h.scrollbars.set([{ orientation: 'vertical', testId: 'scrollbar' }]));
			await settle(fixture);
			const root = byTestId('root');
			const scrollbar = byTestId('scrollbar');
			await waitFor(fixture, () => expect(scrollbar).not.toHaveAttribute('hidden'));
			expect(getComputedStyle(scrollbar).opacity).toBe('0');

			pointer('pointerenter', root, { pointerType: 'mouse' });
			pointer('pointermove', byTestId('viewport'), { pointerType: 'mouse' });
			fixture.detectChanges();
			expect(getComputedStyle(scrollbar).opacity).toBe('1');

			pointer('pointerleave', root, { pointerType: 'mouse' });
			fixture.detectChanges();
			expect(getComputedStyle(scrollbar).opacity).toBe('0');
		} finally {
			style.remove();
		}
	});
});
