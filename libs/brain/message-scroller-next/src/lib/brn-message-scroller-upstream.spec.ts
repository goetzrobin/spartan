import { ChangeDetectionStrategy, Component } from '@angular/core';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { BrnMessageScrollerContent } from './brn-message-scroller-content';
import { BrnMessageScrollerProvider } from './brn-message-scroller-provider';
import { type FixtureMessage, settle, setup, type SetupOverrides } from './brn-message-scroller-testing.test';
import { BrnMessageScrollerViewport } from './brn-message-scroller-viewport';

const THREE: readonly FixtureMessage[] = [
	{ id: 'message-1', height: 80 },
	{ id: 'message-2', height: 80 },
	{ id: 'message-3', height: 80 },
];

function upstream(overrides: SetupOverrides) {
	return setup({ autoScroll: false, viewportHeight: 100, messages: THREE, ...overrides });
}

function topInViewport(view: Awaited<ReturnType<typeof upstream>>, id: string): number {
	return view.getByTestId(`item-${id}`).getBoundingClientRect().top - view.viewport.getBoundingClientRect().top;
}

@Component({
	imports: [BrnMessageScrollerProvider, BrnMessageScrollerViewport, BrnMessageScrollerContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMessageScrollerProvider>
			<div brnMessageScrollerViewport>
				<div brnMessageScrollerContent data-testid="content" role="list" aria-busy="true" [aria-relevant]="_relevant">
					<div>message-1</div>
				</div>
			</div>
		</div>
	`,
})
class LiveRegionHost {
	protected readonly _relevant = 'additions text';
}

describe('BrnMessageScroller against the shadcn message scroller', () => {
	it('exposes derived state, a labelled viewport, and button state [msc-18]', async () => {
		const view = await upstream({ defaultScrollPosition: 'start' });
		const button = view.getByTestId('scroll-end');

		expect(view.viewport.tabIndex).toBe(0);
		expect(view.viewport.getAttribute('role')).toBe('region');
		expect(view.viewport.getAttribute('aria-label')).toBe('Messages');
		expect(view.content.getAttribute('role')).toBe('log');
		expect(view.content.getAttribute('aria-relevant')).toBe('additions');
		expect(view.getByTestId('root').dataset['scrollable']).toBe('end');
		expect(view.scroller.scrollable()).toMatchObject({ start: false, end: true });
		expect(button.dataset['active']).toBe('true');
		expect(button.hasAttribute('inert')).toBe(false);
		expect(button.hidden).toBe(false);
		expect(button.tabIndex).toBe(0);
	});

	it('allows content live-region semantics to be overridden [msc-19]', async () => {
		const view = await render(LiveRegionHost);
		const content = view.getByTestId('content');

		expect(content.getAttribute('role')).toBe('list');
		expect(content.getAttribute('aria-busy')).toBe('true');
		expect(content.getAttribute('aria-relevant')).toBe('additions text');
	});

	it('opens at the end by default [msc-20]', async () => {
		const view = await upstream({});
		const button = view.getByTestId('scroll-end');

		expect(view.viewport.scrollTop).toBe(140);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: false });
		expect(button.dataset['active']).toBe('false');
		expect(button.hidden).toBe(false);
		expect(view.viewport.hasAttribute('data-pending-scroll')).toBe(false);
		expect(view.getByTestId('root').hasAttribute('data-pending-scroll')).toBe(false);
	});

	it('drops data-pending-scroll when the transcript is empty [msc-24]', async () => {
		const view = await upstream({ messages: [] });

		expect(view.viewport.hasAttribute('data-pending-scroll')).toBe(false);
		expect(view.getByTestId('root').hasAttribute('data-pending-scroll')).toBe(false);
	});

	it('opens at the end when autoScroll starts engaged [msc-27]', async () => {
		const view = await upstream({ autoScroll: true });

		expect(view.viewport.scrollTop).toBe(140);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: false });
	});

	it('opens at the start with defaultScrollPosition [msc-28]', async () => {
		const view = await upstream({ defaultScrollPosition: 'start' });

		expect(view.viewport.scrollTop).toBe(0);
		expect(view.scroller.scrollable()).toMatchObject({ start: false, end: true });
	});

	it('does not follow later appends while resting at the end without autoScroll [msc-29]', async () => {
		const view = await upstream({ defaultScrollPosition: 'end' });
		expect(view.viewport.scrollTop).toBe(140);

		view.host.messages.set([...THREE, { id: 'message-4', height: 80 }]);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(140);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: true });
	});

	it('follows later appends while resting at the end with autoScroll [msc-30]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });
		expect(view.viewport.scrollTop).toBe(140);

		view.host.messages.set([...THREE, { id: 'message-4', height: 80 }]);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(220);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: false });
	});

	it('places bulk appended anchors near the top without autoScroll [msc-31]', async () => {
		const view = await upstream({ defaultScrollPosition: 'end' });
		expect(view.viewport.scrollTop).toBe(140);

		view.host.messages.set([
			...THREE,
			{ id: 'message-4', height: 80, anchor: true },
			{ id: 'message-5', height: 80 },
			{ id: 'message-6', height: 80, anchor: true },
			{ id: 'message-7', height: 80 },
		]);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(176);
		expect(view.scroller.scrollable()).toMatchObject({ start: true, end: true });
	});

	it('holds a newly appended anchor at the reading line while the reply streams with autoScroll [msc-32]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });
		expect(view.viewport.scrollTop).toBe(140);

		view.host.messages.set([...THREE, { id: 'message-4', height: 40, anchor: true }]);
		await settle(view);

		expect(view.viewport.scrollTop).toBe(176);
		expect(topInViewport(view, 'message-4')).toBe(64);

		view.host.messages.set([...THREE, { id: 'message-4', height: 160, anchor: true }]);
		await settle(view);

		expect(topInViewport(view, 'message-4')).toBe(64);
	});

	it('hands off from the anchor hold to following once the streamed reply fills the viewport [msc-33]', async () => {
		const view = await upstream({ autoScroll: true, defaultScrollPosition: 'end' });
		const turn = { id: 'message-4', height: 20, anchor: true };
		expect(view.viewport.scrollTop).toBe(140);

		view.host.messages.set([...THREE, turn]);
		await settle(view);
		expect(view.viewport.scrollTop).toBe(176);
		expect(topInViewport(view, 'message-4')).toBe(64);

		view.host.messages.set([...THREE, turn, { id: 'message-5', height: 8 }]);
		await settle(view);
		expect(view.viewport.scrollTop).toBe(176);
		expect(topInViewport(view, 'message-4')).toBe(64);

		view.host.messages.set([...THREE, turn, { id: 'message-5', height: 60 }]);
		await settle(view);
		expect(view.viewport.scrollTop).toBe(220);
		expect(view.scroller.scrollable().end).toBe(false);

		view.host.messages.set([...THREE, turn, { id: 'message-5', height: 100 }]);
		await settle(view);
		expect(view.viewport.scrollTop).toBe(260);
		expect(view.scroller.scrollable().end).toBe(false);
	});
});
