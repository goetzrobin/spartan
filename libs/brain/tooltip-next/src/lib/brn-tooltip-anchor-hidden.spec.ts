import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="scroller" style="height: 60px; overflow: auto">
			<div style="height: 300px">
				<div brnTooltip [open]="true">
					<button brnTooltipTrigger>Trigger</button>
					<div brnTooltipPopup *brnTooltipPortal data-testid="popup">Popup</div>
				</div>
			</div>
		</div>
	`,
})
class ScrollerHost {}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settleUntil(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let pass = 0; pass < 40 && !done(); pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
	expect(done()).toBe(true);
}

describe('BrnTooltip positioner', () => {
	it('marks the anchor hidden while a scrolling ancestor clips it [tt-211]', async () => {
		const fixture = TestBed.createComponent(ScrollerHost);
		await settleUntil(fixture, () => document.querySelector('[data-testid="popup"]') !== null);
		const positioner = get('popup').closest('brn-popover-positioner');
		if (positioner === null) throw new Error('the tooltip popup has no positioner');
		const scroller = get('scroller');
		await settleUntil(fixture, () => positioner.hasAttribute('data-side'));
		expect(positioner.hasAttribute('data-anchor-hidden')).toBe(false);

		scroller.scrollTop = 200;
		await settleUntil(fixture, () => positioner.hasAttribute('data-anchor-hidden'));

		scroller.scrollTop = 0;
		await settleUntil(fixture, () => !positioner.hasAttribute('data-anchor-hidden'));
		fixture.destroy();
	});
});
