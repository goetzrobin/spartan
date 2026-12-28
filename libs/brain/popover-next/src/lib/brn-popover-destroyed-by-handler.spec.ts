import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports } from '../index';
import { find, settle } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="true" (openChange)="changed($event)">
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup"><input /></div>
		</div>
	`,
})
class DestroyingHost {
	public readonly popover = viewChild.required(BrnPopover);
	public readonly destroys: { host: () => void } = { host: () => undefined };

	protected changed(open: boolean): void {
		if (!open) return;
		this.popover().api.close();
		this.destroys.host();
	}
}

describe.each(brnChangeDetectionModes)('a popover whose handler closes it and removes it (%s)', (_mode, providers) => {
	it('throws nothing and leaves nothing behind on the page', async () => {
		TestBed.configureTestingModule({ providers });
		const overflow = () => [document.documentElement, document.body].map((node) => node.style.overflowY);
		const before = overflow();
		const fixture = TestBed.createComponent(DestroyingHost);
		await settle(fixture);
		const { popover, destroys } = fixture.componentInstance;
		destroys.host = () => {
			fixture.destroy();
		};
		expect(() => {
			popover().api.open();
		}).not.toThrow();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect({
			popup: find('popup'),
			inert: document.querySelectorAll('[inert]').length,
			backdrops: document.querySelectorAll('[data-brn-popover-backdrop]').length,
			overflow: overflow(),
		}).toEqual({ popup: null, inert: 0, backdrops: 0, overflow: before });
	});
});
