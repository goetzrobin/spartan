import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { BrnMessageScrollerContent } from './brn-message-scroller-content';
import { BrnMessageScrollerItem } from './brn-message-scroller-item';
import { BrnMessageScrollerProvider } from './brn-message-scroller-provider';
import { settle } from './brn-message-scroller-testing.test';
import { BrnMessageScrollerViewport } from './brn-message-scroller-viewport';

@Component({
	imports: [BrnMessageScrollerProvider, BrnMessageScrollerViewport, BrnMessageScrollerContent, BrnMessageScrollerItem],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMessageScrollerProvider defaultScrollPosition="start">
			<div brnMessageScrollerViewport data-testid="viewport" style="height: 100px; overflow: auto">
				<div brnMessageScrollerContent>
					<div style="height: 80px">lead</div>
					<section>
						<div style="height: 120px"></div>
						<div brnMessageScrollerItem messageId="nested" style="height: 40px">nested</div>
					</section>
					<div style="height: 300px">tail</div>
				</div>
			</div>
		</div>
	`,
})
class NestedHost {
	public readonly provider = viewChild.required(BrnMessageScrollerProvider);
}

describe('BrnMessageScroller nested targets', () => {
	it('scrolls to a registered message that sits inside a content row, as 1.x does', async () => {
		const view = await render(NestedHost);
		await settle(view);
		const viewport = view.getByTestId('viewport');

		expect(view.fixture.componentInstance.provider().scrollToMessage('nested')).toBe(true);
		await settle(view);

		expect(viewport.scrollTop).toBe(200);
	});
});
