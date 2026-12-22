import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopover, type BrnPopoverChangeDetails, BrnPopoverImports } from '../index';
import { find, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="open()" (openChangeDetails)="changed($event)" (openChangeComplete)="completed.push($event)">
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Content</div>
		</div>
	`,
})
class AnswerHost {
	public readonly popover = viewChild.required(BrnPopover);
	public readonly open = signal(true);
	public readonly holds = signal(true);
	public readonly accepts = signal(true);
	public readonly completed: boolean[] = [];

	public changed(details: BrnPopoverChangeDetails): void {
		if (details.open) return;
		if (this.holds()) details.preventUnmountOnClose();
		if (this.accepts()) this.open.set(false);
	}
}

describe.each(brnChangeDetectionModes)('BrnPopover closed and unmounted in one batch (%s)', (_mode, providers) => {
	async function create(): Promise<ComponentFixture<AnswerHost>> {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(AnswerHost);
		await until(fixture, () => find('popup') !== null);
		await settle(fixture);
		fixture.componentInstance.completed.length = 0;
		return fixture;
	}

	it.each([true, false])('unmounts, and completes the close once, when the close holds: %s', async (holds) => {
		const fixture = await create();
		const host = fixture.componentInstance;
		host.holds.set(holds);
		host.popover().api.close();
		host.popover().api.unmount();
		expect(host.completed).toEqual([]);
		fixture.detectChanges();
		expect(find('popup')).toBeNull();
		expect(host.completed).toEqual([]);
		await settle(fixture);
		expect(host.completed).toEqual([false]);
	});

	it('stays open when the parent does not accept the close', async () => {
		const fixture = await create();
		const host = fixture.componentInstance;
		host.accepts.set(false);
		host.popover().api.close();
		host.popover().api.unmount();
		await settle(fixture);
		expect(find('popup')).not.toBeNull();
		expect(host.completed).toEqual([]);
	});

	it('stays mounted after a held close until it is unmounted', async () => {
		const fixture = await create();
		const host = fixture.componentInstance;
		host.popover().api.close();
		await settle(fixture);
		expect(find('popup')).not.toBeNull();
		expect(host.completed).toEqual([]);
		host.popover().api.unmount();
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(host.completed).toEqual([false]);
	});
});
