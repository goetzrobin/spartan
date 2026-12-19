import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopover, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p data-testid="page">Page</p>
		<div brnPopover #popover="brnPopover" [modal]="false">
			<button brnPopoverTrigger data-testid="trigger">Toggle</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class GuardHost {
	public readonly popover = viewChild.required<BrnPopover>('popover');
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(brnChangeDetectionModes)('BrnPopover swipe guard (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<GuardHost>;
	let popover: BrnPopover;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(GuardHost);
		await settle(fixture);
		popover = fixture.componentInstance.popover();
		popover.api.open();
		await settle(fixture);
		expect(find('content')).not.toBeNull();
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('ignores outside presses while a swipe is guarded and until a press that is not the release click', async () => {
		popover.behavior.guardSwipe({ type: 'swipe-started', source: 'area' });
		await userEvent.click(document.body, { position: { x: 1, y: 1 } });
		await settle(fixture);
		expect(popover.isOpen()).toBe(true);

		popover.behavior.guardSwipe({ type: 'swipe-finished', source: 'area' });
		popover.behavior.guardSwipe({ type: 'clicked', release: true });
		await userEvent.click(document.body, { position: { x: 1, y: 1 } });
		await settle(fixture);
		expect(popover.isOpen()).toBe(true);

		popover.behavior.guardSwipe({ type: 'pointer-pressed' });
		await userEvent.click(document.body, { position: { x: 1, y: 1 } });
		await settle(fixture);
		expect(popover.isOpen()).toBe(false);
	});

	it('lets an outside press dismiss once the guard is removed', async () => {
		popover.behavior.guardSwipe({ type: 'swipe-started', source: 'area' });
		popover.behavior.guardSwipe({ type: 'guard-removed', source: 'area' });
		await userEvent.click(document.body, { position: { x: 1, y: 1 } });
		await settle(fixture);
		expect(popover.isOpen()).toBe(false);
	});

	it('keeps ignoring outside presses when the guard of another source is removed', async () => {
		popover.behavior.guardSwipe({ type: 'swipe-started', source: 'area' });
		popover.behavior.guardSwipe({ type: 'guard-removed', source: 'sibling' });
		await userEvent.click(document.body, { position: { x: 1, y: 1 } });
		await settle(fixture);
		expect(popover.isOpen()).toBe(true);
	});
});
