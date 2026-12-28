import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	type OnInit,
	inject,
	input,
	signal,
	viewChild,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports } from '../index';
import { clickMouse, find, get, pressEscape, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({ selector: '[brnClosesOnInit]' })
class ClosesOnInit implements OnInit {
	private readonly _popover = inject(BrnPopover);
	public ngOnInit(): void {
		this._popover.api.close();
	}
}

@Directive({ selector: '[brnOpensOnInit]' })
class OpensOnInit implements OnInit {
	public readonly brnOpensOnInit = input.required<BrnPopover>();
	public ngOnInit(): void {
		this.brnOpensOnInit().api.open();
	}
}

@Component({
	imports: [BrnPopoverImports, ClosesOnInit],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover #outer="brnPopover">
			<div brnPopoverPopup *brnPopoverPortal data-testid="outer">
				Outer
				<div brnPopover #inner="brnPopover" [modal]="modal()">
					<div brnPopoverPopup *brnPopoverPortal data-testid="inner"><span brnClosesOnInit>Inner</span></div>
				</div>
			</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class ClosingHost {
	public readonly modal = signal(false);
	public readonly outer = viewChild.required<BrnPopover>('outer');
	public readonly inner = viewChild<BrnPopover>('inner');
}

@Component({
	imports: [BrnPopoverImports, OpensOnInit],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover #second="brnPopover">
			<div brnPopoverPopup *brnPopoverPortal data-testid="second">Second</div>
		</div>
		<div brnPopover #first="brnPopover">
			<div brnPopoverPopup *brnPopoverPortal data-testid="first"><span [brnOpensOnInit]="second">First</span></div>
		</div>
	`,
})
class OpeningHost {
	public readonly first = viewChild.required<BrnPopover>('first');
	public readonly second = viewChild.required<BrnPopover>('second');
}

describe.each(brnChangeDetectionModes)('events sent while a popover opens (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function openOuterThenInner(modal: boolean): Promise<ComponentFixture<ClosingHost>> {
		const fixture = TestBed.createComponent(ClosingHost);
		fixture.componentInstance.modal.set(modal);
		await settle(fixture);
		fixture.componentInstance.outer().api.open();
		await until(fixture, () => find('outer') !== null && fixture.componentInstance.inner()?.modal() === modal);
		fixture.componentInstance.inner()?.api.open();
		await settle(fixture);
		expect(fixture.componentInstance.inner()?.isOpen()).toBe(false);
		expect(fixture.componentInstance.outer().isOpen()).toBe(true);
		return fixture;
	}

	it('gives Escape to the popover below a modal one whose content closed it in ngOnInit', async () => {
		const fixture = await openOuterThenInner(true);
		pressEscape();
		expect(fixture.componentInstance.outer().isOpen()).toBe(false);
		fixture.destroy();
	});

	it('leaves the page free after the content of a modal popover closed it in ngOnInit', async () => {
		const overflow = () => [document.documentElement, document.body].map((node) => node.style.overflowY);
		const before = overflow();
		const fixture = await openOuterThenInner(true);
		expect({
			inert: document.querySelectorAll('[inert]').length,
			backdrops: document.querySelectorAll('[data-brn-popover-backdrop]').length,
			overflow: overflow(),
		}).toEqual({ inert: 0, backdrops: 0, overflow: before });
		fixture.destroy();
	});

	it('gives Escape to the popover below one that is not modal and closed in ngOnInit', async () => {
		const fixture = await openOuterThenInner(false);
		pressEscape();
		expect(fixture.componentInstance.outer().isOpen()).toBe(false);
		fixture.destroy();
	});

	it('gives an outside press to the popover below one that is not modal and closed in ngOnInit', async () => {
		const fixture = await openOuterThenInner(false);
		clickMouse(get('outside'));
		expect(fixture.componentInstance.outer().isOpen()).toBe(false);
		fixture.destroy();
	});

	it('known limit, as before the queue: Escape closes the first popover, not the second one that its content opened in ngOnInit', async () => {
		const fixture = TestBed.createComponent(OpeningHost);
		await settle(fixture);
		const { first, second } = fixture.componentInstance;
		first().api.open();
		await until(fixture, () => find('first') !== null && find('second') !== null);
		pressEscape();
		expect([first().isOpen(), second().isOpen()]).toEqual([false, true]);
		fixture.destroy();
	});
});
