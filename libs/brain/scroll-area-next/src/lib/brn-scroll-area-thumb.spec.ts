import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { afterEach } from 'vitest';
import { BrnScrollAreaImports } from '../index';
import { BrnScrollArea } from './brn-scroll-area';
import { BOTH, createHost, type HostScrollbar, type ScrollAreaHost } from './brn-scroll-area-host.test';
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

@Component({
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnScrollArea><div brnScrollAreaThumb></div></div>
	`,
})
class ThumbOutsideScrollbar {}

function bare(h: ScrollAreaHost): void {
	h.width.set(null);
	h.height.set(null);
	h.content.set('none');
}

function captureMock(thumb: HTMLElement) {
	let captured: number | null = null;
	define(thumb, {
		setPointerCapture: (pointerId: number) => {
			captured = pointerId;
		},
		hasPointerCapture: (pointerId: number) => pointerId === captured,
		releasePointerCapture: (pointerId: number) => {
			if (pointerId === captured) captured = null;
		},
	});
	return {
		dropCapture: () => {
			captured = null;
		},
	};
}

describe('BrnScrollAreaThumb', () => {
	afterEach(() => vi.useRealTimers());

	it('throws a descriptive error when rendered outside BrnScrollAreaScrollbar [sa-75]', () => {
		expect(() => TestBed.createComponent(ThumbOutsideScrollbar).detectChanges()).toThrow(
			'BrnScrollAreaThumb must be placed inside a brn-scroll-area-scrollbar element. ' +
				'It takes its orientation from that scrollbar and moves along its track. ' +
				'Fix: wrap it in `<brn-scroll-area-scrollbar>` or an element with `brnScrollAreaScrollbar`.',
		);
	});

	it('handles a thumb gesture when no viewport is mounted [sa-76]', async () => {
		const { fixture } = createHost((h) => {
			bare(h);
			h.viewport.set(false);
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, thumbTestId: 'thumb' }]);
		});
		await settle(fixture);
		const thumb = byTestId('thumb');
		const setPointerCapture = vi.fn();
		define(thumb, { setPointerCapture, hasPointerCapture: () => false });
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		expect(setPointerCapture).toHaveBeenCalledExactlyOnceWith(1);
		pointer('pointermove', thumb, { clientY: 20, pointerId: 1, buttons: 1 });
		fixture.detectChanges();
		expect(thumb).not.toHaveAttribute('data-scrolling');
		expect(thumb.style.transform).toBe('');
		pointer('pointerup', thumb, { pointerId: 1 });
		fixture.detectChanges();
		expect(thumb).not.toHaveAttribute('data-scrolling');
	});

	it('handles the scrollbar unmounting from a user pointer-move callback [sa-77]', async () => {
		const { fixture, host } = createHost((h) => {
			bare(h);
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, testId: 'scrollbar', thumbTestId: 'thumb' }]);
		});
		await settle(fixture);
		host.thumbMoved.set(() => {
			host.scrollbars.set([]);
			fixture.detectChanges();
		});
		const viewport = byTestId('viewport');
		const thumb = byTestId('thumb');
		define(thumb, { setPointerCapture: () => undefined });
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		expect(errorsDuring(() => pointer('pointermove', thumb, { clientY: 20, pointerId: 1, buttons: 1 }))).toEqual([]);
		expect(queryTestId('scrollbar')).toBe(null);
		expect(viewport.scrollTop).toBe(0);
	});

	it('handles the viewport unmounting from a user pointer-up callback [sa-78]', async () => {
		const { fixture, host } = createHost((h) => {
			bare(h);
			h.viewportStyle.set('scroll-snap-type: y mandatory');
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, thumbTestId: 'thumb' }]);
		});
		await settle(fixture);
		host.thumbReleased.set(() => {
			host.viewport.set(false);
			fixture.detectChanges();
		});
		const viewport = byTestId('viewport');
		const thumb = byTestId('thumb');
		define(thumb, { setPointerCapture: () => undefined, hasPointerCapture: () => false });
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe('none');
		expect(errorsDuring(() => pointer('pointerup', thumb, { pointerId: 1 }))).toEqual([]);
		expect(queryTestId('viewport')).toBe(null);
		expect(machineOf(fixture).kind).toBe('idle');
	});

	it('clears scrolling state on pointer cancel without releasing stale capture [sa-81]', async () => {
		const { fixture } = createHost((h) => {
			h.contentWidth.set(200);
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, testId: 'scrollbar', thumbTestId: 'thumb' }]);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		const scrollbar = byTestId('scrollbar');
		const thumb = byTestId('thumb');
		const release = vi.fn();
		define(viewport, { clientHeight: 200, scrollHeight: 1000, scrollTop: 0 });
		define(scrollbar, { offsetHeight: 200 });
		define(thumb, {
			offsetHeight: 40,
			setPointerCapture: () => undefined,
			hasPointerCapture: () => false,
			releasePointerCapture: release,
		});
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('pointermove', thumb, { clientY: 20, pointerId: 1, buttons: 1 });
		await waitFor(fixture, () => expect(scrollbar).toHaveAttribute('data-scrolling'));
		pointer('pointercancel', thumb, { pointerId: 1 });
		expect(release).not.toHaveBeenCalled();
		await waitFor(fixture, () => expect(scrollbar).not.toHaveAttribute('data-scrolling'));
	});

	it('ends a drag whose release was missed instead of scrolling on hover [sa-82]', async () => {
		const { fixture } = createHost((h) => {
			h.contentWidth.set(200);
			h.viewportStyle.set('width: 100%; height: 100%; scroll-snap-type: y mandatory');
			h.scrollbars.set([
				{ orientation: 'vertical', keepMounted: true, thumbTestId: 'thumb', style: 'width: 10px; height: 200px' },
			]);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		const thumb = byTestId('thumb');
		await waitFor(fixture, () => expect(thumb.offsetHeight).toBeGreaterThan(0));
		define(thumb, { setPointerCapture: () => undefined, hasPointerCapture: () => false });

		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe('none');
		pointer('pointermove', thumb, { clientY: 20, pointerId: 1, buttons: 1 });
		expect(viewport.scrollTop).toBeGreaterThan(0);
		const scrolled = viewport.scrollTop;

		pointer('pointermove', thumb, { clientY: 60, pointerId: 2, buttons: 0 });
		expect(viewport.scrollTop).toBe(scrolled);
		expect(viewport.style.scrollSnapType).toBe('none');

		pointer('pointermove', thumb, { clientY: 60, pointerId: 1, buttons: 1 });
		expect(viewport.scrollTop).toBeGreaterThan(scrolled);
		const continued = viewport.scrollTop;
		fixture.detectChanges();
		expect(thumb).toHaveAttribute('data-scrolling');

		pointer('pointermove', thumb, { clientY: 100, pointerId: 1, buttons: 0 });
		fixture.detectChanges();
		expect(viewport.scrollTop).toBe(continued);
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
		expect(thumb).not.toHaveAttribute('data-scrolling');

		pointer('pointermove', thumb, { clientY: 140, pointerId: 1, buttons: 0 });
		expect(viewport.scrollTop).toBe(continued);
	});

	it('clears horizontal scrolling state on pointer cancel [sa-83]', async () => {
		const { fixture } = createHost((h) => {
			h.contentHeight.set(200);
			h.scrollbars.set([{ orientation: 'horizontal', keepMounted: true, testId: 'scrollbar', thumbTestId: 'thumb' }]);
		});
		await settle(fixture);
		const viewport = byTestId('viewport');
		const scrollbar = byTestId('scrollbar');
		const thumb = byTestId('thumb');
		const release = vi.fn();
		define(viewport, { clientWidth: 200, scrollWidth: 1000, scrollLeft: 0 });
		define(scrollbar, { offsetWidth: 200 });
		define(thumb, {
			offsetWidth: 40,
			setPointerCapture: () => undefined,
			hasPointerCapture: () => false,
			releasePointerCapture: release,
		});
		pointer('pointerdown', thumb, { clientX: 0, pointerId: 1 });
		pointer('pointermove', thumb, { clientX: 20, pointerId: 1, buttons: 1 });
		await waitFor(fixture, () => expect(scrollbar).toHaveAttribute('data-scrolling'));
		pointer('pointercancel', thumb, { pointerId: 1 });
		expect(release).not.toHaveBeenCalled();
		await waitFor(fixture, () => expect(scrollbar).not.toHaveAttribute('data-scrolling'));
	});
});

describe('BrnScrollAreaThumb horizontal dragging', () => {
	async function horizontal(direction: 'ltr' | 'rtl') {
		const { fixture } = createHost((h) => {
			h.direction.set(direction);
			h.contentHeight.set(200);
			h.scrollbars.set([
				{
					orientation: 'horizontal',
					keepMounted: true,
					testId: 'scrollbar',
					thumbTestId: 'thumb',
					style: 'display: flex; width: 200px; height: 10px',
				},
			]);
		});
		await settle(fixture);
		const thumb = byTestId('thumb');
		await waitFor(fixture, () => expect(thumb.offsetWidth).toBeGreaterThan(0));
		return { fixture, scrollbar: byTestId('scrollbar'), thumb, viewport: byTestId('viewport') };
	}

	it('updates LTR scroll position and pointer capture state [sa-79]', async () => {
		const { fixture, scrollbar, thumb, viewport } = await horizontal('ltr');
		const setPointerCapture = vi.spyOn(thumb, 'setPointerCapture').mockImplementation(() => undefined);
		const releasePointerCapture = vi.spyOn(thumb, 'releasePointerCapture').mockImplementation(() => undefined);
		const rect = thumb.getBoundingClientRect();
		const y = rect.top + rect.height / 2;
		pointer('pointerdown', thumb, { clientX: rect.left + rect.width / 2, clientY: y, buttons: 1 });
		pointer('gotpointercapture', thumb, { pointerId: 1 });
		pointer('pointermove', thumb, { clientX: rect.left + rect.width / 2 + 20, clientY: y, buttons: 1 });
		fixture.detectChanges();
		expect(setPointerCapture).toHaveBeenCalledTimes(1);
		expect(viewport.scrollLeft).toBeGreaterThan(0);
		expect(scrollbar).toHaveAttribute('data-scrolling');
		pointer('pointerup', thumb, { clientX: rect.left + rect.width / 2 + 20, clientY: y });
		expect(releasePointerCapture).toHaveBeenCalled();
	});

	it('uses the negative RTL range and clears scrolling on pointer cancel [sa-80]', async () => {
		const { fixture, scrollbar, thumb, viewport } = await horizontal('rtl');
		const rect = thumb.getBoundingClientRect();
		const y = rect.top + rect.height / 2;
		pointer('pointerdown', thumb, { clientX: rect.left + rect.width / 2, clientY: y, buttons: 1 });
		pointer('pointermove', thumb, { clientX: rect.left + rect.width / 2 - 20, clientY: y, buttons: 1 });
		fixture.detectChanges();
		expect(viewport.scrollLeft).toBeLessThan(0);
		expect(scrollbar).toHaveAttribute('data-scrolling');
		expect(errorsDuring(() => pointer('pointercancel', thumb, { pointerId: 1 }))).toEqual([]);
		await waitFor(fixture, () => expect(scrollbar).not.toHaveAttribute('data-scrolling'));
	});
});

describe('BrnScrollAreaThumb scroll snap', () => {
	async function withSnap() {
		const { fixture } = createHost((h) => {
			h.contentWidth.set(200);
			h.viewportStyle.set('width: 100%; height: 100%; scroll-snap-type: y mandatory');
			h.scrollbars.set([{ orientation: 'vertical', keepMounted: true, thumbTestId: 'thumb' }]);
		});
		await settle(fixture);
		return { viewport: byTestId('viewport'), thumb: byTestId('thumb') };
	}

	it('disables viewport scroll snap while dragging and restores it on release [sa-84]', async () => {
		const { viewport, thumb } = await withSnap();
		captureMock(thumb);
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe('none');
		pointer('pointerup', thumb, { pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
	});

	it('restores viewport scroll snap on pointer cancel [sa-85]', async () => {
		const { viewport, thumb } = await withSnap();
		captureMock(thumb);
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe('none');
		pointer('pointercancel', thumb, { pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
	});

	it('ignores a second pointer while a drag is active [sa-86]', async () => {
		const { viewport, thumb } = await withSnap();
		captureMock(thumb);
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 2 });
		expect(viewport.style.scrollSnapType).toBe('none');
		pointer('pointerup', thumb, { pointerId: 2 });
		expect(viewport.style.scrollSnapType).toBe('none');
		pointer('pointerup', thumb, { pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
	});

	it('lets a new pointer take over when capture was silently dropped [sa-87]', async () => {
		const { viewport, thumb } = await withSnap();
		const capture = captureMock(thumb);
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('gotpointercapture', thumb, { pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe('none');
		capture.dropCapture();
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 2 });
		pointer('pointerup', thumb, { pointerId: 2 });
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
	});

	it('lets a new pointer take over through the track when the capture of the thumb was silently dropped', async () => {
		const { viewport, thumb } = await withSnap();
		const capture = captureMock(thumb);
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('gotpointercapture', thumb, { pointerId: 1 });
		capture.dropCapture();
		const track = byTestId('scrollbar-vertical');
		pointer('pointerdown', track, { clientY: track.getBoundingClientRect().bottom - 1, pointerId: 2 });
		pointer('pointerup', track, { pointerId: 2 });
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
	});

	it('ignores a second pointer while the thumb holds a capture that no event has confirmed yet', async () => {
		const { viewport, thumb } = await withSnap();
		captureMock(thumb);
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 2 });
		pointer('pointerup', thumb, { pointerId: 2 });
		expect(viewport.style.scrollSnapType).toBe('none');
	});

	it('lets a new pointer take over while the capture of the drag was never granted', async () => {
		const { viewport, thumb } = await withSnap();
		define(thumb, { setPointerCapture: () => undefined, hasPointerCapture: () => false });
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe('none');
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 2 });
		pointer('pointerup', thumb, { pointerId: 2 });
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
	});

	it('lets go of nothing on release once the thumb reported that the capture was lost', async () => {
		const { thumb } = await withSnap();
		const release = vi.fn();
		define(thumb, { setPointerCapture: () => undefined, releasePointerCapture: release });
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('gotpointercapture', thumb, { pointerId: 1 });
		pointer('lostpointercapture', thumb, { pointerId: 1 });
		pointer('pointerup', thumb, { pointerId: 1 });
		expect(release).not.toHaveBeenCalled();
	});

	it('keeps the capture of a drag when a lost capture names another pointer', async () => {
		const { thumb } = await withSnap();
		const release = vi.fn();
		define(thumb, { setPointerCapture: () => undefined, releasePointerCapture: release });
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('gotpointercapture', thumb, { pointerId: 1 });
		pointer('lostpointercapture', thumb, { pointerId: 3 });
		pointer('pointerup', thumb, { pointerId: 1 });
		expect(release).toHaveBeenCalledExactlyOnceWith(1);
	});

	it('releases the capture on release only after the browser confirmed it', async () => {
		const { thumb } = await withSnap();
		const release = vi.fn();
		define(thumb, { setPointerCapture: () => undefined, releasePointerCapture: release });
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('pointerup', thumb, { pointerId: 1 });
		expect(release).not.toHaveBeenCalled();
		pointer('pointerdown', thumb, { clientY: 0, pointerId: 1 });
		pointer('gotpointercapture', thumb, { pointerId: 1 });
		pointer('pointerup', thumb, { pointerId: 1 });
		expect(release).toHaveBeenCalledExactlyOnceWith(1);
	});

	it('sends one release and one cancel to the model for a pointerup and a pointercancel on the thumb', async () => {
		const { fixture } = createHost((h) => h.scrollbars.set([{ orientation: 'vertical', thumbTestId: 'thumb' }]));
		await settle(fixture);
		const root = fixture.debugElement.query(By.directive(BrnScrollArea)).injector.get(BrnScrollArea);
		const send = vi.spyOn(root, 'send');
		const thumb = byTestId('thumb');
		pointer('pointerup', thumb, { pointerId: 1 });
		pointer('pointercancel', thumb, { pointerId: 1 });
		const types = send.mock.calls.map(([event]) => event.type);
		expect(types.filter((type) => type === 'pointer-released')).toHaveLength(1);
		expect(types.filter((type) => type === 'pointer-cancelled')).toHaveLength(1);
	});

	it('ignores non-primary pointer presses [sa-88]', async () => {
		const { viewport, thumb } = await withSnap();
		const setPointerCapture = vi.fn();
		define(thumb, { setPointerCapture });
		pointer('pointerdown', thumb, { button: 2, clientY: 0, pointerId: 1 });
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
		expect(setPointerCapture).not.toHaveBeenCalled();
	});
});

describe('BrnScrollAreaThumb data-scrolling', () => {
	afterEach(() => vi.useRealTimers());

	it('adds [data-scrolling] attribute when viewport is scrolled in the correct direction [sa-89]', async () => {
		const { fixture } = createHost((h) =>
			h.scrollbars.set([
				{ orientation: 'vertical', keepMounted: true, thumbTestId: 'vertical' },
				{ orientation: 'horizontal', keepMounted: true, thumbTestId: 'horizontal' },
			]),
		);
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
});

describe('BrnScrollAreaThumb pointer moves', () => {
	it('does not measure on a pointer move over the thumb while no drag is active', async () => {
		const { fixture } = createHost((h) => h.scrollbars.set([{ orientation: 'vertical', thumbTestId: 'thumb' }]));
		await settle(fixture);
		const thumb = byTestId('thumb');
		const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
		try {
			pointer('pointermove', thumb, { clientY: 20, pointerId: 1, buttons: 0 });
			expect(rect).not.toHaveBeenCalled();
		} finally {
			rect.mockRestore();
		}
	});
});

describe('BrnScrollAreaThumb drags beside the other axis', () => {
	async function draggingVertically() {
		const { fixture, host } = createHost((h) => {
			h.viewportStyle.set('width: 100%; height: 100%; scroll-snap-type: y mandatory');
			h.scrollbars.set(BOTH.map((bar) => ({ ...bar, keepMounted: true })));
		});
		await settle(fixture);
		const [vertical, horizontal] = [byTestId('thumb-vertical'), byTestId('thumb-horizontal')];
		const capture = captureMock(vertical);
		captureMock(horizontal);
		pointer('pointerdown', vertical, { clientY: 0, pointerId: 1 });
		pointer('gotpointercapture', vertical, { pointerId: 1 });
		return { fixture, host, horizontal, capture, viewport: byTestId('viewport') };
	}

	function tap(thumb: HTMLElement): void {
		pointer('pointerdown', thumb, { clientX: 0, pointerId: 2 });
		pointer('pointerup', thumb, { pointerId: 2 });
	}

	it('asks the thumb that is dragged, not the one that is pressed', async () => {
		const { horizontal, capture, viewport } = await draggingVertically();
		tap(horizontal);
		expect(viewport.style.scrollSnapType).toBe('none');
		capture.dropCapture();
		tap(horizontal);
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
	});

	it.each<readonly [string, readonly HostScrollbar[]]>([
		['is removed', [{ orientation: 'horizontal', keepMounted: true }]],
		['loses its thumb', BOTH.map((bar) => ({ ...bar, keepMounted: true, thumb: bar.orientation === 'horizontal' }))],
	])('lets a new pointer take over when the dragged scrollbar %s', async (_, scrollbars) => {
		const { fixture, host, horizontal, viewport } = await draggingVertically();
		host.scrollbars.set(scrollbars);
		await settle(fixture);
		expect(viewport.style.scrollSnapType).toBe('none');
		tap(horizontal);
		expect(viewport.style.scrollSnapType).toBe('y mandatory');
	});
});
