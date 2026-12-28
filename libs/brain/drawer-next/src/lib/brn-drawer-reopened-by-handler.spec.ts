import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { BrnDrawer, BrnDrawerImports, type BrnDrawerSnapPointChangeDetails } from '../index';
import { settle } from './brn-drawer-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnDrawer
			[snapPoints]="['100px', '200px']"
			defaultSnapPoint="100px"
			(openChange)="changed($event)"
			(snapPointChangeDetails)="details($event)"
		>
			<div brnDrawerViewport *brnDrawerPortal>
				<div brnDrawerPopup>Drawer</div>
			</div>
		</div>
	`,
})
class ReopeningHost {
	public readonly popover = viewChild.required(BrnDrawer, { read: BrnPopover });
	public readonly opens: boolean[] = [];
	public readonly reasons: string[] = [];

	protected changed(open: boolean): void {
		this.opens.push(open);
		if (this.opens.length > 1) return;
		this.popover().api.close();
		this.popover().api.open();
	}

	protected details(details: BrnDrawerSnapPointChangeDetails): void {
		this.reasons.push(details.reason);
	}
}

describe('a drawer whose handler closes it and opens it again', () => {
	it('gives the reason of the close to the snap point that the close resets', async () => {
		const fixture = TestBed.createComponent(ReopeningHost);
		await settle(fixture);
		const host = fixture.componentInstance;
		host.popover().api.open();
		await settle(fixture);
		expect(host.opens).toEqual([true, false, true]);
		expect(host.popover().isOpen()).toBe(true);
		expect(host.reasons).toEqual(['imperative-action']);
		fixture.destroy();
	});
});
