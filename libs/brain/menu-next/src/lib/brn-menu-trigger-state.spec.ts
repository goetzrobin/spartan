import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenu, BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="open()" (openChange)="onOpenChange($event)" (openChangeDetails)="veto($event)">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem>Item</button>
			</div>
		</div>
		<button type="button" data-testid="outside">Outside</button>
	`,
})
class TriggerStateHost {
	public readonly menu = viewChild.required(BrnMenu);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly onlyOpens = signal(false);
	public readonly vetoClickOpen = signal(false);

	public onOpenChange(next: boolean): void {
		if (!this.onlyOpens() || next) this.open.set(next);
	}

	public veto(details: BrnPopoverChangeDetails): void {
		if (this.vetoClickOpen() && details.open && details.event.type === 'click') details.cancel();
	}
}

describe('BrnMenuTrigger state', () => {
	let fixture: ComponentFixture<TriggerStateHost>;
	let host: TriggerStateHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(TriggerStateHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('marks the trigger with data-popup-open and data-pressed while open [menu-549]', async () => {
		const trigger = get('trigger');
		expect(trigger.hasAttribute('data-popup-open')).toBe(false);
		expect(trigger.hasAttribute('data-pressed')).toBe(false);

		trigger.click();
		await settle(fixture);

		expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		expect(trigger.hasAttribute('data-pressed')).toBe(true);
	});

	it('stays open, with data-popup-open on the trigger, when a controlled close is refused [menu-550]', async () => {
		host.open.set(false);
		host.onlyOpens.set(true);
		await settle(fixture);
		const trigger = get('trigger');

		await userEvent.click(trigger);
		await until(fixture, () => {
			expect(find('menu')).not.toBeNull();
		});
		expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		expect(host.menu().isOpen()).toBe(true);

		await userEvent.click(get('outside'), { force: true });
		await settle(fixture);

		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		expect(host.menu().isOpen()).toBe(true);
	});

	it('does not open from the keyboard when a click handler refuses the open [menu-558]', async () => {
		host.vetoClickOpen.set(true);
		await settle(fixture);
		get('trigger').focus();

		await userEvent.keyboard('[Enter]');
		await settle(fixture);

		expect(find('menu')).toBeNull();
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	});
});

@Component({
	imports: [BrnMenuImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="true">
			<button brnPopoverTrigger>Open</button>
			<div brnPopoverPopup *brnPopoverPortal>
				<div brnMenu>
					@if (native()) {
						<button brnMenuTrigger aria-label="More" data-testid="menu-trigger"></button>
					} @else {
						<span brnMenuTrigger aria-label="More" data-testid="menu-trigger"></span>
					}
				</div>
			</div>
		</div>
	`,
})
class InPopoverHost {
	public readonly native = signal(true);
}

describe('BrnMenuTrigger inside a popover', () => {
	let fixture: ComponentFixture<InPopoverHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(InPopoverHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('has no role on a native button inside a popover [menu-559]', async () => {
		await until(fixture, () => {
			expect(find('menu-trigger')).not.toBeNull();
		});
		expect(get('menu-trigger').hasAttribute('role')).toBe(false);
	});

	it('has the button role inside a popover when it is not a native button [menu-560]', async () => {
		fixture.componentInstance.native.set(false);
		await until(fixture, () => {
			expect(find('menu-trigger')?.tagName).toBe('SPAN');
		});
		expect(get('menu-trigger').getAttribute('role')).toBe('button');
	});
});
