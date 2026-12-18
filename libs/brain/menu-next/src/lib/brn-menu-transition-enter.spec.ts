import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until, wait } from './brn-menu-testing.test';

function trackStartingStyle(id: string): { seen: () => boolean; stop: () => void } {
	const selector = `[data-testid="${id}"][data-starting-style]`;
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

const enterCss = `
	.brn-menu-transition-enter { opacity: 1; transition: opacity 300ms linear !important; }
	.brn-menu-transition-enter[data-starting-style] { opacity: 0; }
`;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [defaultOpen]="menuOpen()">
			<button brnMenuTrigger data-testid="trigger">Trigger</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu-popup">
				<button brnMenuItem>Item</button>
				<ng-container brnSubmenu [defaultOpen]="subDefault()" [open]="subOpen()">
					<button brnSubmenuTrigger data-testid="submenu-trigger">Submenu</button>
					@if (subPopup()) {
						<div brnMenuPopup *brnMenuPortal data-testid="submenu-popup" [class]="subClass()">
							<button brnMenuItem>Sub item</button>
						</div>
					}
				</ng-container>
			</div>
		</div>
	`,
})
class EnterHost {
	public readonly menuOpen = signal(false);
	public readonly subDefault = signal(false);
	public readonly subOpen = signal<boolean | undefined>(undefined);
	public readonly subClass = signal('');
	public readonly subPopup = signal(true);
}

describe('BrnMenu enter transition', () => {
	let fixture: ComponentFixture<EnterHost>;
	let host: EnterHost;
	const trackers: { stop: () => void }[] = [];
	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = enterCss;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	async function create(setup: (host: EnterHost) => void): Promise<void> {
		fixture = TestBed.createComponent(EnterHost);
		host = fixture.componentInstance;
		setup(host);
		await settle(fixture);
	}

	function tracking(id: string): { seen: () => boolean } {
		const tracker = trackStartingStyle(id);
		trackers.push(tracker);
		return tracker;
	}

	afterEach(() => {
		trackers.splice(0).forEach((tracker) => tracker.stop());
		fixture.destroy();
	});

	async function openWithKeyboard(): Promise<void> {
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
	}

	const submenuInstant = () => get('submenu-popup').hasAttribute('data-instant');

	it('plays the enter transition for a controlled-open submenu when its parent opens [menu-446]', async () => {
		await create((h) => h.subOpen.set(true));
		const submenu = tracking('submenu-popup');
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		await until(fixture, () => expect(submenu.seen()).toBe(true));
	});

	it('plays the enter transition for a submenu opened by the user [menu-450]', async () => {
		await create((h) => h.menuOpen.set(true));
		await until(fixture, () => expect(find('submenu-trigger')).not.toBeNull());
		const submenu = tracking('submenu-popup');
		await userEvent.click(get('submenu-trigger'));
		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		await until(fixture, () => expect(submenu.seen()).toBe(true));
	});

	it('plays the enter transition for a submenu whose parent opened instantly [menu-451]', async () => {
		await create((h) => h.subDefault.set(true));
		const submenu = tracking('submenu-popup');
		await openWithKeyboard();
		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		await until(fixture, () => expect(submenu.seen()).toBe(true));
	});

	function trackInstant(id: string): { seen: () => boolean } {
		const selector = `[data-testid="${id}"][data-instant="click"]`;
		const state = { seen: document.querySelector(selector) !== null };
		const observer = new MutationObserver(() => {
			if (document.querySelector(selector) !== null) state.seen = true;
		});
		observer.observe(document.body, { subtree: true, childList: true, attributes: true });
		trackers.push({
			stop: () => {
				observer.disconnect();
			},
		});
		return { seen: () => state.seen };
	}

	it('marks an initially open submenu as instant when its parent opened instantly [menu-452]', async () => {
		await create((h) => {
			h.subDefault.set(true);
			h.subClass.set('brn-menu-transition-enter');
		});
		const submenu = trackInstant('submenu-popup');
		await openWithKeyboard();

		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		expect(get('menu-popup').getAttribute('data-instant')).toBe('click');
		await until(fixture, () => expect(submenu.seen()).toBe(true));
		await until(fixture, () => expect(submenuInstant()).toBe(false));
	});

	it('marks a submenu that mounts with `open` set as instant when its parent opened instantly [menu-453]', async () => {
		await create((h) => {
			h.subOpen.set(true);
			h.subClass.set('brn-menu-transition-enter');
		});
		const submenu = trackInstant('submenu-popup');
		await openWithKeyboard();

		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		expect(get('menu-popup').getAttribute('data-instant')).toBe('click');
		await until(fixture, () => expect(submenu.seen()).toBe(true));
		await until(fixture, () => expect(submenuInstant()).toBe(false));
	});

	it('clears the inherited instant type after the initial open [menu-454]', async () => {
		await create((h) => h.subOpen.set(true));
		await openWithKeyboard();
		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		await until(fixture, () => expect(submenuInstant()).toBe(false));

		host.subOpen.set(false);
		await until(fixture, () => expect(find('submenu-popup')).toBeNull());
		host.subOpen.set(true);
		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		expect(submenuInstant()).toBe(false);
	});

	it('clears the inherited instant type when a controlled close interrupts the entry [menu-455]', async () => {
		await create((h) => {
			h.subOpen.set(true);
			h.subClass.set('brn-menu-transition-enter');
		});
		await openWithKeyboard();
		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());

		host.subOpen.set(false);
		await until(fixture, () => expect(find('submenu-popup')).toBeNull());
		host.subOpen.set(true);
		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		expect(submenuInstant()).toBe(false);
	});

	it('clears the inherited instant type when the popup is not initially rendered [menu-456]', async () => {
		await create((h) => {
			h.subDefault.set(true);
			h.subPopup.set(false);
		});
		await openWithKeyboard();
		await until(fixture, () => expect(find('menu-popup')?.getAttribute('data-instant')).toBe('click'));
		await wait(100);

		host.subPopup.set(true);
		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		expect(submenuInstant()).toBe(false);
	});

	it('does not mark a closed submenu as instant when it is later opened programmatically [menu-457]', async () => {
		await create((h) => {
			h.subOpen.set(false);
			h.subDefault.set(true);
		});
		await openWithKeyboard();
		await until(fixture, () => expect(find('menu-popup')).not.toBeNull());
		expect(get('menu-popup').getAttribute('data-instant')).toBe('click');

		host.subOpen.set(true);
		await until(fixture, () => expect(find('submenu-popup')).not.toBeNull());
		expect(submenuInstant()).toBe(false);
	});
});
