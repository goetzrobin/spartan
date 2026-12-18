import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until, wait } from './brn-menu-testing.test';

function trackSelector(selector: string): { seen: () => boolean; stop: () => void } {
	let seen = document.querySelector(selector) !== null;
	const observer = new MutationObserver(() => {
		if (document.querySelector(selector) !== null) seen = true;
	});
	observer.observe(document.body, { subtree: true, childList: true, attributes: true });
	return {
		seen: () => seen,
		stop: () => {
			observer.disconnect();
		},
	};
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [defaultOpen]="true">
			<button brnMenuTrigger data-testid="trigger">Trigger</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu-popup">
				<button brnMenuItem>Item</button>
			</div>
		</div>
	`,
})
class OpenMenuHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [defaultOpen]="menuDefault()">
			<button brnMenuTrigger data-testid="trigger">Trigger</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu-popup">
				<button brnMenuItem>Item</button>
				<ng-container brnSubmenu [defaultOpen]="true">
					<button brnSubmenuTrigger data-testid="submenu-trigger">Submenu</button>
					@if (showPopup()) {
						<div brnMenuPopup *brnMenuPortal data-testid="submenu-popup">
							<button brnMenuItem>Sub item</button>
						</div>
					}
				</ng-container>
			</div>
		</div>
	`,
})
class SubmenuHost {
	public readonly menuDefault = signal(false);
	public readonly showPopup = signal(true);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu keepMounted>
			<button brnMenuTrigger data-testid="trigger">Trigger</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu-popup">
				<button brnMenuItem>Item</button>
				<ng-container brnSubmenu [defaultOpen]="true">
					<button brnSubmenuTrigger data-testid="submenu-trigger">Submenu</button>
					<div brnMenuPopup *brnMenuPortal data-testid="submenu-popup">
						<button brnMenuItem>Sub item</button>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class KeptParentHost {}

describe('BrnMenu popup open from the start', () => {
	let fixture: ComponentFixture<unknown>;
	const trackers: { stop: () => void }[] = [];

	function startingStyle(id: string): { seen: () => boolean } {
		const tracker = trackSelector(`[data-testid="${id}"][data-starting-style]`);
		trackers.push(tracker);
		return tracker;
	}

	async function create<T>(type: new () => T, setup: (host: T) => void = () => undefined): Promise<T> {
		const created = TestBed.createComponent(type);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created.componentInstance;
	}

	async function openWithKeyboard(): Promise<void> {
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
	}

	afterEach(() => {
		trackers.splice(0).forEach((tracker) => tracker.stop());
		fixture.destroy();
	});

	it('plays the enter transition for a submenu that is open when its parent opens [menu-445]', async () => {
		const submenu = startingStyle('submenu-popup');
		await create(SubmenuHost);

		await userEvent.click(get('trigger'));

		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		await until(fixture, () => expect(submenu.seen()).toBe(true));
	});

	it('does not play the enter transition for a menu that is open on the first render [menu-447]', async () => {
		const menu = startingStyle('menu-popup');
		await create(OpenMenuHost);

		await until(fixture, () => expect(find('menu-popup')).not.toBeNull());
		await wait(100);

		expect(menu.seen()).toBe(false);
	});

	it('does not play the enter transition for a submenu inside a menu that is open on the first render [menu-448]', async () => {
		const menu = startingStyle('menu-popup');
		const submenu = startingStyle('submenu-popup');
		await create(SubmenuHost, (host) => host.menuDefault.set(true));

		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		await wait(100);

		expect(menu.seen()).toBe(false);
		expect(submenu.seen()).toBe(false);
	});

	it('does not play the enter transition for a submenu when the parent popup is kept mounted [menu-449]', async () => {
		const style = document.createElement('style');
		style.textContent = '[data-anchor-hidden] { visibility: hidden; }';
		document.head.append(style);
		try {
			const submenu = startingStyle('submenu-popup');
			await create(KeptParentHost);

			await userEvent.click(get('trigger'));

			await until(fixture, () => expect(get('menu-popup').checkVisibility()).toBe(true));
			await wait(100);

			expect(submenu.seen()).toBe(false);
		} finally {
			style.remove();
		}
	});

	it('plays the enter transition for a submenu whose parent opened instantly [menu-451]', async () => {
		const submenu = startingStyle('submenu-popup');
		await create(SubmenuHost);

		await openWithKeyboard();

		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		await until(fixture, () => expect(submenu.seen()).toBe(true));
	});

	it('clears the inherited instant type when the popup is not initially rendered [menu-456]', async () => {
		const host = await create(SubmenuHost, (h) => h.showPopup.set(false));

		await openWithKeyboard();

		await until(fixture, () => expect(get('menu-popup').getAttribute('data-instant')).toBe('click'));
		await wait(100);

		host.showPopup.set(true);
		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		expect(get('submenu-popup').hasAttribute('data-instant')).toBe(false);
	});
});
