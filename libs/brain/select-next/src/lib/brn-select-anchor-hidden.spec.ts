import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="scroller" style="height: 60px; overflow: auto">
			<div style="height: 300px">
				<div brnSelect defaultOpen [alignItemWithTrigger]="false">
					<button brnSelectTrigger>Trigger</button>
					<div brnSelectPopup *brnSelectPortal data-testid="popup">Popup</div>
				</div>
			</div>
		</div>
	`,
})
class ClippedAnchorHost {}

function positioner(): HTMLElement {
	const element = get('popup').closest<HTMLElement>('brn-popover-positioner');
	if (element === null) throw new Error('the popup has no positioner');
	return element;
}

describe('SelectPositioner.test.tsx › positionerConformanceTests, clipped anchor', () => {
	it('marks the anchor hidden while a scrolling ancestor clips it [sel-573]', async () => {
		const fixture = TestBed.createComponent(ClippedAnchorHost);
		await until(fixture, () => {
			expect(find('popup')?.hasAttribute('data-open')).toBe(true);
		});
		await settle(fixture);
		expect(positioner().hasAttribute('data-anchor-hidden')).toBe(false);

		get('scroller').scrollTop = 200;
		await until(fixture, () => {
			expect(positioner().hasAttribute('data-anchor-hidden')).toBe(true);
		});

		get('scroller').scrollTop = 0;
		await until(fixture, () => {
			expect(positioner().hasAttribute('data-anchor-hidden')).toBe(false);
		});
	});
});
