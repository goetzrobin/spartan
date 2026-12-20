import { type AfterViewInit, ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenu, BrnMenuImports } from '../index';
import { get, settle } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (showRoot()) {
			<div brnMenu (openChange)="changes.push($event)" (openChangeDetails)="details.push($event)">
				<button brnMenuTrigger id="trigger-a" data-testid="trigger-a">Trigger A</button>
				<button brnMenuTrigger id="trigger-b" data-testid="trigger-b">Trigger B</button>
				<div brnMenuPopup *brnMenuPortal data-testid="menu">
					<div brnMenuItem>Item</div>
				</div>
			</div>
		}
	`,
})
class RequestHost {
	public readonly menu = viewChild(BrnMenu);
	public readonly showRoot = signal(true);
	public readonly changes: boolean[] = [];
	public readonly details: BrnPopoverChangeDetails[] = [];

	public api(): BrnMenu['api'] {
		const menu = this.menu();
		if (menu === undefined) throw new Error('no menu');
		return menu.api;
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu (openChange)="changes.push($event)">
			<button brnMenuTrigger id="trigger">Trigger</button>
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
class OpenOnMountHost implements AfterViewInit {
	public readonly menu = viewChild.required(BrnMenu);
	public readonly changes: boolean[] = [];

	ngAfterViewInit(): void {
		this.menu().api.open();
	}
}

const menuShown = () => document.querySelector('[role="menu"]') !== null;

describe('BrnMenu root open change requests', () => {
	let fixture: ComponentFixture<RequestHost>;
	let host: RequestHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(RequestHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('opens a menu asked to open right after it was created [menu-116]', async () => {
		const mounted = TestBed.createComponent(OpenOnMountHost);
		await settle(mounted);
		expect(mounted.componentInstance.changes[0]).toBe(true);
		expect(menuShown()).toBe(true);
		mounted.destroy();
	});

	it('does not report an open request while the menu is already open [menu-117]', async () => {
		host.api().open();
		await settle(fixture);
		expect(menuShown()).toBe(true);
		expect(host.changes).toEqual([true]);
		host.api().open();
		await settle(fixture);
		expect(host.changes).toEqual([true]);
	});

	it('does not report a close request while the menu is already closed [menu-118]', async () => {
		expect(menuShown()).toBe(false);
		host.api().close();
		await settle(fixture);
		expect(host.changes).toEqual([]);
	});

	it('drops a request made after the menu was removed [menu-119]', async () => {
		const api = host.api();
		host.showRoot.set(false);
		await settle(fixture);
		api.open();
		await settle(fixture);
		expect(host.changes).toEqual([]);
		expect(menuShown()).toBe(false);
	});

	it('reports the trigger that opened the menu for a close that names no trigger [menu-120]', async () => {
		await userEvent.click(get('trigger-b'));
		await settle(fixture);
		expect(menuShown()).toBe(true);
		host.changes.length = 0;
		host.details.length = 0;
		host.api().close();
		await settle(fixture);
		expect(host.changes).toEqual([false]);
		expect(host.details.map((detail) => detail.triggerId)).toEqual([get('trigger-b').id]);
	});
});
