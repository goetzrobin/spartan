import { fireEvent } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import { FIVE_ROWS, settle, setup } from './brn-message-scroller-testing.test';

describe('BrnMessageScroller', () => {
	it('scrollToEnd moves the viewport to max scroll and updates scrollable edges [old-msc-1]', async () => {
		const view = await setup();
		view.viewport.scrollTop = 0;
		await settle(view);

		expect(view.scroller.scrollToEnd({ behavior: 'auto' })).toBe(true);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(300);
		expect(view.scroller.scrollable().end).toBe(false);
		expect(view.scroller.scrollable().start).toBe(true);
	});

	it('scrollToStart resets scrollTop to zero [old-msc-2]', async () => {
		const view = await setup();

		view.scroller.scrollToEnd({ behavior: 'auto' });
		expect(view.scroller.scrollToStart({ behavior: 'auto' })).toBe(true);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(0);
		expect(view.scroller.scrollable().start).toBe(false);
	});

	it('scrollToMessage targets a registered item [old-msc-3]', async () => {
		const view = await setup({ autoScroll: false });

		expect(view.scroller.scrollToMessage('3', { behavior: 'auto' })).toBe(true);
		expect(view.getByTestId('item-3')).toBeTruthy();
		await settle(view);
		expect(view.viewport.scrollTop).toBe(200);
		expect(view.getByTestId('item-3').getBoundingClientRect().top).toBe(view.viewport.getBoundingClientRect().top);
	});

	it('exposes a default aria-label on jump buttons [old-msc-4]', async () => {
		const view = await setup();

		expect(view.getByTestId('scroll-end').getAttribute('aria-label')).toBe('Scroll to end');
		expect(view.getByTestId('scroll-start').getAttribute('aria-label')).toBe('Scroll to start');
	});

	it('mirrors direction on jump buttons [old-msc-5]', async () => {
		const view = await setup();

		expect(view.getByTestId('scroll-end').getAttribute('data-direction')).toBe('end');
		expect(view.getByTestId('scroll-start').getAttribute('data-direction')).toBe('start');
	});

	it('marks the end button inactive at the bottom and scrolls on click when active [old-msc-6]', async () => {
		const view = await setup({ autoScroll: false });

		view.scroller.scrollToEnd({ behavior: 'auto' });
		await settle(view);

		const endButton = view.getByTestId('scroll-end');
		expect(endButton.getAttribute('data-active')).toBe('false');

		view.viewport.scrollTop = 50;
		await settle(view);

		expect(endButton.getAttribute('data-active')).toBe('true');

		endButton.click();
		await vi.waitFor(() => {
			expect(view.viewport.scrollTop).toBe(300);
		});
	});

	it('userScrollIntent releases follow-bottom so append reconcile does not force the end [old-msc-7]', async () => {
		const view = await setup({ autoScroll: true });

		view.scroller.scrollToEnd({ behavior: 'auto' });
		await settle(view);
		fireEvent.wheel(view.viewport);
		view.viewport.scrollTop = 40;
		await settle(view);
		const before = view.viewport.scrollTop;

		view.host.messages.set([...FIVE_ROWS, { id: '6', height: 80 }]);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(before);
	});

	it('rebuilds the visibility observer when scrollMargin or peek changes [old-msc-8]', async () => {
		const rootMargins: string[] = [];
		class FakeIntersectionObserver {
			public readonly root = null;
			public readonly rootMargin = '';
			public readonly thresholds: readonly number[] = [];
			constructor(_callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
				rootMargins.push(options?.rootMargin ?? '');
			}
			observe(): void {
				return;
			}
			unobserve(): void {
				return;
			}
			disconnect(): void {
				return;
			}
			takeRecords(): IntersectionObserverEntry[] {
				return [];
			}
		}
		vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);

		try {
			const view = await setup({ autoScroll: false });

			view.scroller.observeVisibility();
			expect(rootMargins.at(-1)).toBe('-64px 0px 0px 0px');

			view.host.scrollMargin.set(24);
			view.host.scrollPreviousItemPeek.set(80);
			view.detectChanges();
			expect(rootMargins).toHaveLength(2);
			expect(rootMargins.at(-1)).toBe('-104px 0px 0px 0px');
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it('recommits scrollable when scrollEdgeThreshold changes [old-msc-9]', async () => {
		const view = await setup({ autoScroll: false });

		view.viewport.scrollTop = 295;
		await settle(view);

		expect(view.scroller.scrollable().end).toBe(false);

		view.host.scrollEdgeThreshold.set(2);
		view.detectChanges();

		expect(view.scroller.scrollable().end).toBe(true);
	});

	it('ignores public commands after destroy [old-msc-10]', async () => {
		const view = await setup({ autoScroll: true });
		const scroller = view.scroller;

		view.fixture.destroy();
		const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
		const frameSpy = vi.spyOn(globalThis, 'requestAnimationFrame');

		expect(scroller.scrollToEnd({ behavior: 'auto' })).toBe(false);
		expect(scroller.scrollToStart({ behavior: 'auto' })).toBe(false);
		expect(scroller.scrollToMessage('1')).toBe(false);
		scroller.observeVisibility();

		expect(setTimeoutSpy).not.toHaveBeenCalled();
		expect(frameSpy).not.toHaveBeenCalled();
		setTimeoutSpy.mockRestore();
		frameSpy.mockRestore();
	});

	it('preserveScrollOnPrepend restores scroll when earlier rows are inserted [old-msc-11]', async () => {
		const rows = ['a', 'b', 'c', 'd'].map((id) => ({ id, height: 80 }));
		const view = await setup({ autoScroll: false, messages: rows });

		view.viewport.scrollTop = 100;
		await settle(view);
		const before = view.viewport.scrollTop;

		view.host.messages.set([{ id: 'pre-1', height: 80 }, { id: 'pre-2', height: 80 }, ...rows]);
		await settle(view);

		expect(view.viewport.scrollTop).toBeGreaterThanOrEqual(before);
		expect(view.viewport.scrollTop).toBe(before + 160);
	});
});
