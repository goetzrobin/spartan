import { computed } from '@angular/core';
import { fireEvent } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import { type FixtureMessage, settle, setup, type SetupOverrides } from './brn-message-scroller-testing.test';

const THREE: readonly FixtureMessage[] = [
	{ id: 'message-1', height: 80, anchor: true },
	{ id: 'message-2', height: 80 },
	{ id: 'message-3', height: 80 },
];

const OVERFLOWING_TURN: readonly FixtureMessage[] = [
	{ id: 'message-1', height: 100 },
	{ id: 'message-2', height: 40, anchor: true },
	{ id: 'message-3', height: 160 },
];

function upstream(overrides: SetupOverrides) {
	return setup({ autoScroll: false, viewportHeight: 100, messages: THREE, ...overrides });
}

type View = Awaited<ReturnType<typeof upstream>>;

function pause(ms: number): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

async function observed(view: View) {
	view.scroller.observeVisibility();
	await settle(view);
	return view;
}

describe('BrnMessageScroller visibility and edge cases against the shadcn message scroller', () => {
	it('keeps following when a state commit sees growth before the coalesced resize handler [msc-44]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });
		expect(view.viewport.scrollTop).toBe(140);
		await pause(300);

		view.host.messages.set([THREE[0]!, THREE[1]!, { id: 'message-3', height: 160 }]);
		view.detectChanges();
		view.viewport.dispatchEvent(new Event('scroll'));
		view.detectChanges();

		expect(view.scroller.scrollable().end).toBe(false);
		expect(view.getByTestId('scroll-end').dataset['active']).toBe('false');

		await settle(view);
		expect(view.viewport.scrollTop).toBe(220);
		expect(view.scroller.scrollable().end).toBe(false);
	});

	it('does not let "last-anchor" with autoScroll yank content to the bottom [msc-54]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'last-anchor', messages: OVERFLOWING_TURN });
		expect(view.viewport.scrollTop).toBe(36);
		expect(view.scroller.scrollable().end).toBe(true);

		view.host.messages.set([OVERFLOWING_TURN[0]!, OVERFLOWING_TURN[1]!, { id: 'message-3', height: 220 }]);
		await settle(view);
		expect(view.viewport.scrollTop).toBe(36);
		expect(view.scroller.scrollable().end).toBe(true);

		fireEvent.wheel(view.viewport);
		view.viewport.scrollTop = view.viewport.scrollHeight - view.viewport.clientHeight;
		await settle(view);

		view.host.messages.set([OVERFLOWING_TURN[0]!, OVERFLOWING_TURN[1]!, { id: 'message-3', height: 260 }]);
		await settle(view);
		expect(view.viewport.scrollTop).toBe(300);
		expect(view.scroller.scrollable().end).toBe(false);
	});

	it('keeps duplicate message ids identity-safe during unmount [msc-63]', async () => {
		const view = await upstream({
			messages: [
				{ id: 'duplicate', key: 'duplicate-a', height: 80 },
				{ id: 'duplicate', key: 'duplicate-b', height: 80 },
			],
		});

		view.host.messages.set([{ id: 'duplicate', key: 'duplicate-b', height: 80 }]);
		await settle(view);

		expect(view.scroller.scrollToMessage('duplicate')).toBe(true);
	});

	it('preserves the first visible message when older messages are prepended [msc-64]', async () => {
		const view = await upstream({ messages: THREE.map((row) => ({ ...row, anchor: false })) });
		view.viewport.scrollTop = 80;
		await settle(view);

		view.host.messages.set([{ id: 'message-0', height: 40 }, ...THREE.map((row) => ({ ...row, anchor: false }))]);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(120);
	});

	it('exposes visible ids and the current anchor only when subscribed [msc-65]', async () => {
		const view = await observed(await upstream({ defaultScrollPosition: 'start' }));

		expect(view.scroller.visibility()).toEqual({
			currentAnchorId: 'message-1',
			visibleMessageIds: ['message-1', 'message-2'],
		});

		view.viewport.scrollTop = 90;
		await settle(view);

		expect(view.scroller.visibility()).toEqual({
			currentAnchorId: 'message-1',
			visibleMessageIds: ['message-2', 'message-3'],
		});
	});

	it('uses IntersectionObserver for subscribed visibility when available [msc-66]', async () => {
		const observers: TestIntersectionObserver[] = [];
		class TestIntersectionObserver implements IntersectionObserver {
			public readonly root: Element | Document | null;
			public readonly rootMargin = '';
			public readonly thresholds: readonly number[] = [];
			constructor(
				private readonly _callback: IntersectionObserverCallback,
				options?: IntersectionObserverInit,
			) {
				this.root = options?.root ?? null;
				observers.push(this);
			}
			public trigger(entries: readonly (readonly [Element, boolean])[]): void {
				this._callback(
					entries.map(([target, isIntersecting]) => ({
						target,
						isIntersecting,
						intersectionRatio: isIntersecting ? 1 : 0,
						boundingClientRect: new DOMRectReadOnly(),
						intersectionRect: new DOMRectReadOnly(),
						rootBounds: null,
						time: 0,
					})),
					this,
				);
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
		vi.stubGlobal('IntersectionObserver', TestIntersectionObserver);
		try {
			const view = await observed(await upstream({ defaultScrollPosition: 'start' }));
			const observer = observers[0];
			const trigger = (entries: readonly (readonly [string, boolean])[]) =>
				observer?.trigger(entries.map(([id, intersecting]) => [view.getByTestId(`item-${id}`), intersecting]));
			expect(observer?.root).toBe(view.viewport);

			trigger([
				['message-1', true],
				['message-2', true],
			]);
			await settle(view);
			expect(view.scroller.visibility()).toEqual({
				currentAnchorId: 'message-1',
				visibleMessageIds: ['message-1', 'message-2'],
			});

			view.viewport.scrollTop = 90;
			trigger([
				['message-1', false],
				['message-2', true],
				['message-3', true],
			]);
			await settle(view);
			expect(view.scroller.visibility()).toEqual({
				currentAnchorId: 'message-1',
				visibleMessageIds: ['message-2', 'message-3'],
			});
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it('reports the anchor within the peek zone as current, not the one above it [msc-67]', async () => {
		const view = await observed(
			await upstream({
				defaultScrollPosition: 'start',
				messages: [
					{ id: 'm0', height: 80, anchor: true },
					{ id: 'm1', height: 80, anchor: true },
					{ id: 'm2', height: 80 },
					{ id: 'm3', height: 80 },
				],
			}),
		);

		view.viewport.scrollTop = 40;
		await settle(view);

		expect(view.scroller.visibility().currentAnchorId).toBe('m1');
	});

	it('does not rerender state subscribers when derived state is unchanged [msc-68]', async () => {
		const view = await upstream({ messages: [{ id: 'message-1', height: 40 }] });
		const renders: number[] = [];
		const subscriber = computed(() => {
			renders.push(renders.length);
			return view.scroller.scrollable();
		});
		subscriber();
		const before = renders.length;

		view.viewport.dispatchEvent(new Event('scroll'));
		await settle(view);
		subscriber();

		expect(renders.length).toBe(before);
	});
});
