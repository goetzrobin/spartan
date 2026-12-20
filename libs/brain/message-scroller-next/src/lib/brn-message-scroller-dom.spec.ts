import { describe, expect, it } from 'vitest';
import {
	brnMeasureMessageScroller,
	brnMessageScrollerGap,
	brnMessageScrollerItemsOf,
	brnMessageScrollerPadding,
} from './brn-message-scroller-dom';
import { engineOf, setup } from './brn-message-scroller-testing.test';
import {
	brnMessageScrollerContentBottom,
	brnMessageScrollerContentTop,
	brnMessageScrollerResolve,
} from './model/brn-message-scroller-geometry';
import {
	BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS,
	brnInitialMessageScrollerState,
} from './model/brn-message-scroller-model';

function spacerOf(content: HTMLElement): HTMLElement {
	const spacer = content.querySelector<HTMLElement>('[data-message-scroller-spacer]');
	if (spacer === null) throw new Error('the content has no spacer');
	return spacer;
}

describe('message scroller measurement', () => {
	it('excludes the spacer from the measurement [old-msc-19, msc-8]', async () => {
		const view = await setup({ autoScroll: false, messages: [{ id: 'a', height: 80 }] });
		const spacer = spacerOf(view.content);
		spacer.hidden = false;
		spacer.style.height = '9999px';

		const measurement = brnMeasureMessageScroller(engineOf(view).machine());
		if (measurement === null) throw new Error('the scroller measured nothing');

		expect(brnMessageScrollerContentBottom(brnMessageScrollerResolve(measurement, []))).toBe(80);
	});

	it('returns content children excluding the spacer [old-msc-30]', async () => {
		const view = await setup({ autoScroll: false });
		const spacer = spacerOf(view.content);
		const items = ['1', '2', '3', '4', '5'].map((id) => view.getByTestId(`item-${id}`));

		expect(brnMessageScrollerItemsOf(view.content, spacer)).toEqual(items);
		expect(brnMessageScrollerItemsOf(view.content, spacer)).not.toContain(spacer);
	});

	it('converts client rects into content-space and viewport-relative tops [old-msc-32]', async () => {
		const view = await setup({
			autoScroll: false,
			messages: [
				{ id: 'lead', height: 140 },
				{ id: 'a', height: 40 },
				{ id: 'tail', height: 400 },
			],
		});
		view.viewport.style.marginTop = '40px';
		view.viewport.scrollTop = 80;

		const measurement = brnMeasureMessageScroller(engineOf(view).machine());
		const row = view.getByTestId('item-a');
		const layout = measurement === null ? null : brnMessageScrollerResolve(measurement, []);
		const probe = layout?.items.find((item) => item.part === row);
		if (layout === null || probe === undefined) throw new Error('the scroller measured no row a');

		expect(brnMessageScrollerContentTop(probe, layout)).toBe(140);
		expect(probe.top).toBe(60);
	});

	it('reads flex gap from computed style [old-msc-34]', () => {
		const element = document.createElement('div');
		element.style.display = 'flex';
		element.style.gap = '12px';
		document.body.appendChild(element);

		expect(brnMessageScrollerGap(element)).toBe(12);
		expect(brnMessageScrollerGap(null)).toBe(0);
		element.remove();
	});

	it('reads content block padding via the spacer parent [old-msc-35]', async () => {
		const view = await setup({ autoScroll: false });
		view.content.style.paddingTop = '10px';
		view.content.style.paddingBottom = '6px';

		expect(brnMessageScrollerPadding(spacerOf(view.content).parentElement ?? view.content)).toEqual({
			start: 10,
			end: 6,
		});
		expect(brnMeasureMessageScroller(brnInitialMessageScrollerState(BRN_MESSAGE_SCROLLER_DEFAULT_SETTINGS))).toBeNull();
	});
});
