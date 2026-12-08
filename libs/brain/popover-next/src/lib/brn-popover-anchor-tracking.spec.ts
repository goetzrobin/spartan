import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

const SCROLL_BY = 20;

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="scroller" style="height: 72px; overflow: auto">
			<div style="height: 200px">
				<div brnPopover [defaultOpen]="true" [disableAnchorTracking]="still()">
					<button brnPopoverTrigger data-testid="trigger" style="width: 72px; height: 36px">Trigger</button>
					<div brnPopoverContent *brnPopoverPortal data-testid="content" style="width: 52px; height: 24px">Popup</div>
				</div>
			</div>
		</div>
	`,
})
class ScrollHost {
	public readonly still = signal(true);
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await frame();
	}
}

describe.each(brnChangeDetectionModes)('BrnPopover anchor tracking (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function scrolled(still: boolean): Promise<{ trigger: number; before: number; after: number }> {
		const fixture = TestBed.createComponent(ScrollHost);
		fixture.componentInstance.still.set(still);
		await settle(fixture);
		const trigger = get('trigger').getBoundingClientRect().y;
		const before = get('content').getBoundingClientRect().y;
		get('scroller').scrollTop = SCROLL_BY;
		await frame();
		await frame();
		await settle(fixture);
		const moved = get('trigger').getBoundingClientRect().y;
		const after = get('content').getBoundingClientRect().y;
		fixture.destroy();
		return { trigger: trigger - moved, before, after };
	}

	it('does not follow the anchor when its ancestor scrolls [positioner-5]', async () => {
		const { trigger, before, after } = await scrolled(true);
		expect(trigger).toBe(SCROLL_BY);
		expect(after).toBe(before);
	});

	it('follows the anchor through an ancestor scroll by default', async () => {
		const { trigger, before, after } = await scrolled(false);
		expect(trigger).toBe(SCROLL_BY);
		expect(after).toBe(before - SCROLL_BY);
	});
});
