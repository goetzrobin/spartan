import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '../index';
import { BrnPopover, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover #popover="brnPopover" (openChangeDetails)="details($event)">
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class CloseExitHost {
	public readonly popover = viewChild.required<BrnPopover>('popover');
	public holdNow = false;
	public cancelNext = false;
	public readonly closes: BrnPopoverChangeDetails[] = [];

	public details(details: BrnPopoverChangeDetails): void {
		if (details.open) return;
		this.closes.push(details);
		if (this.cancelNext) {
			this.cancelNext = false;
			details.cancel();
		}
		if (this.holdNow) details.preventUnmountOnClose();
	}
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

const content = () => document.querySelector('[data-testid="content"]');

describe.each(brnChangeDetectionModes)('BrnPopover preventUnmountOnClose() (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	let fixture: ComponentFixture<CloseExitHost>;
	let host: CloseExitHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(CloseExitHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('holds the close at once when the handler asks, before any later work runs', async () => {
		host.holdNow = true;
		host.popover().api.open();
		await settle(fixture);
		host.popover().api.close();
		expect(host.popover().api.state()).toMatchObject({ kind: 'closing', exit: 'hold' });
		await settle(fixture);
		expect(content()).not.toBeNull();
	});

	it('holds the close a late call belongs to, while that close is still running', async () => {
		host.popover().api.open();
		await settle(fixture);
		host.popover().api.close();
		host.closes[0]?.preventUnmountOnClose();
		expect(host.popover().api.state()).toMatchObject({ kind: 'closing', exit: 'hold' });
		await settle(fixture);
		expect(content()).not.toBeNull();
	});

	it('ignores a late call from an earlier close, so a later close still unmounts', async () => {
		host.popover().api.open();
		await settle(fixture);
		host.popover().api.close();
		await settle(fixture);
		expect(content()).toBeNull();
		host.popover().api.open();
		await settle(fixture);
		host.popover().api.close();
		host.closes[0]?.preventUnmountOnClose();
		await settle(fixture);
		expect(host.popover().api.state()).toMatchObject({ kind: 'closed' });
		expect(content()).toBeNull();
	});

	it('ignores a late call from a cancelled close, so the next close still unmounts', async () => {
		host.popover().api.open();
		await settle(fixture);
		host.cancelNext = true;
		host.popover().api.close();
		await settle(fixture);
		expect(host.popover().api.state()).toMatchObject({ kind: 'open' });
		host.popover().api.close();
		host.closes[0]?.preventUnmountOnClose();
		await settle(fixture);
		expect(host.popover().api.state()).toMatchObject({ kind: 'closed' });
		expect(content()).toBeNull();
	});

	it('unmounts a held popup when code calls unmount()', async () => {
		host.holdNow = true;
		host.popover().api.open();
		await settle(fixture);
		host.popover().api.close();
		await settle(fixture);
		expect(content()).not.toBeNull();
		host.popover().api.unmount();
		await settle(fixture);
		expect(content()).toBeNull();
		expect(host.popover().api.state()).toMatchObject({ kind: 'closed' });
	});
});
