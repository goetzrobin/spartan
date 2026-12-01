import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover side="top" style="display: block; padding: 120px 0 0 150px">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content" style="width: 120px; height: 40px">
				<div brnPopoverArrow data-testid="arrow" style="width: 10px; height: 10px"></div>
			</div>
		</div>
	`,
})
class ArrowHost {}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(brnChangeDetectionModes)('BrnPopoverArrow (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('sits under the trigger centre, hidden from screen readers, and follows the side', async () => {
		const fixture = TestBed.createComponent(ArrowHost);
		await settle(fixture);
		get('trigger').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		get('trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
		const trigger = get('trigger').getBoundingClientRect();
		const arrow = get('arrow').getBoundingClientRect();
		expect(Math.abs(arrow.left + arrow.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThan(1);
		expect(get('arrow').getAttribute('aria-hidden')).toBe('true');
		expect(get('arrow').dataset['side']).toBe('top');
	});
});
