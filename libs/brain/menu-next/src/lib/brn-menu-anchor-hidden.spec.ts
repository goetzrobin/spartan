import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="scroller" style="height: 60px; overflow: auto">
			<div style="height: 300px">
				<div brnMenu defaultOpen [modal]="false">
					<button brnMenuTrigger>Open menu</button>
					<div brnMenuPopup *brnMenuPortal data-testid="popup">
						<div brnMenuItem>Item</div>
					</div>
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

describe('BrnMenu positioner conformance, clipped anchor', () => {
	it('marks the anchor hidden while a scrolling ancestor clips it [menu-804]', async () => {
		const fixture = TestBed.createComponent(ClippedAnchorHost);
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		await settle(fixture);
		expect(positioner().hasAttribute('data-anchor-hidden')).toBe(false);

		get('scroller').scrollTop = 200;
		await until(fixture, () => expect(positioner().hasAttribute('data-anchor-hidden')).toBe(true));

		get('scroller').scrollTop = 0;
		await until(fixture, () => expect(positioner().hasAttribute('data-anchor-hidden')).toBe(false));
		fixture.destroy();
	});
});
