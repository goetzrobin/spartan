import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnScrollAreaImports } from '../index';
import { byTestId, settle, waitFor } from './brn-scroll-area-testing.test';

@Component({
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="container" style="content-visibility: hidden">
			<div brnScrollArea style="width: 200px; height: 200px">
				<div brnScrollAreaViewport data-testid="viewport" style="width: 100%; height: 100%">
					<div brnScrollAreaContent><div style="height: 1000px"></div></div>
				</div>
				<div brnScrollAreaScrollbar data-testid="scrollbar"><div brnScrollAreaThumb></div></div>
			</div>
		</div>
	`,
})
class HiddenParentArea {}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('BrnScrollAreaViewport hidden at mount, from Base UI ScrollAreaViewport.test.tsx', () => {
	it('reads no viewport layout inside a content-visibility: hidden parent and measures once it is revealed [sa-114]', async () => {
		const scrollHeightGetter = vi.spyOn(Element.prototype, 'scrollHeight', 'get');
		const clientHeightGetter = vi.spyOn(Element.prototype, 'clientHeight', 'get');
		const fixture = TestBed.createComponent(HiddenParentArea);
		await settle(fixture);
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
		await settle(fixture);

		const viewport = byTestId('viewport');
		const viewportReads = () =>
			[...scrollHeightGetter.mock.contexts, ...clientHeightGetter.mock.contexts].filter(
				(element) => element === viewport,
			).length;

		expect(viewportReads()).toBe(0);
		expect(viewport).not.toHaveAttribute('data-has-overflow-y');
		expect(byTestId('scrollbar')).toHaveAttribute('hidden');

		byTestId('container').style.contentVisibility = 'visible';

		await waitFor(fixture, () => expect(viewport).toHaveAttribute('data-has-overflow-y'));
		expect(viewportReads()).toBeGreaterThan(0);
		expect(byTestId('scrollbar')).toBeVisible();
	});
});
