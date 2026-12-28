import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports } from '../index';
import { settle } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

const ENOUGH = 20_000;

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover (openChange)="answer($event)">
			<div brnPopoverPopup *brnPopoverPortal>Popup</div>
		</div>
	`,
})
class LoopHost {
	public readonly popover = viewChild.required(BrnPopover);
	public readonly calls: boolean[] = [];

	public answer(open: boolean): void {
		this.calls.push(open);
		if (this.calls.length >= ENOUGH) return;
		if (open) this.popover().api.close();
		else this.popover().api.open();
	}
}

describe.each(brnChangeDetectionModes)('an app that opens on close and closes on open (%s)', (_mode, providers) => {
	it('gets an error that says so, and does not hang the page', async () => {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(LoopHost);
		await settle(fixture);
		const host = fixture.componentInstance;
		let thrown: unknown = null;
		try {
			host.popover().api.open();
		} catch (error) {
			thrown = error;
		}
		expect(host.calls.length).toBeLessThan(ENOUGH);
		expect(thrown).toMatchObject({ name: 'BrnProgramLoopError' });
		fixture.destroy();
	});
});
