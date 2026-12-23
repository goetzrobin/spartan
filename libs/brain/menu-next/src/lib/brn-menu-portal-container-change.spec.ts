import { ChangeDetectionStrategy, Component, Directive, type OnInit, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #a data-testid="host-a"></div>
		<div #b data-testid="host-b"></div>
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open menu</button>
			<div brnMenuPopup *brnMenuPortal="let _; container: place() === 'a' ? a : b" data-testid="menu">
				<button brnMenuItem data-testid="item">Item 1</button>
			</div>
		</div>
	`,
})
class ContainerHost {
	public readonly place = signal<'a' | 'b'>('a');
}

/** A directive of the app that names the container from code, when it starts. */
@Directive({ selector: '[brnTestSetContainer]' })
class SetContainer implements OnInit {
	private readonly _host = inject(SetFromCodeHost);

	ngOnInit(): void {
		this._host.menuContainer.set('#menu-host');
		this._host.submenuContainer.set('#submenu-host');
	}
}

@Component({
	imports: [BrnMenuImports, SetContainer],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div id="menu-host" data-testid="menu-host"></div>
		<div id="submenu-host" data-testid="submenu-host"></div>
		<div brnMenu [modal]="false" brnTestSetContainer>
			<button brnMenuTrigger data-testid="trigger">Open menu</button>
			<div brnMenuPopup *brnMenuPortal="let _; container: menuContainer()" data-testid="menu">
				<div brnSubmenu>
					<button brnSubmenuTrigger data-testid="submenu-trigger">More</button>
					<div brnMenuPopup *brnMenuPortal="let _; container: submenuContainer()" data-testid="submenu">
						<button brnMenuItem>Item 1</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class SetFromCodeHost {
	public readonly menuContainer = signal<string | null>(null);
	public readonly submenuContainer = signal<string | null>(null);
}

async function toggle(fixture: ComponentFixture<unknown>, open: boolean): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => expect(find('menu') !== null).toBe(open));
}

describe('the container of a menu', () => {
	it('holds the menu [ngmenu-244]', async () => {
		const fixture = TestBed.createComponent(ContainerHost);
		await settle(fixture);
		await toggle(fixture, true);
		expect(get('host-a').contains(get('menu'))).toBe(true);
		expect(get('host-b').childElementCount).toBe(0);
	});

	it('is the new one at the next opening, after the menu was open in another [ngmenu-246, ngmenu-247]', async () => {
		const fixture = TestBed.createComponent(ContainerHost);
		await settle(fixture);
		await toggle(fixture, true);
		expect(get('host-a').contains(get('menu'))).toBe(true);
		await toggle(fixture, false);
		fixture.componentInstance.place.set('b');
		await settle(fixture);
		await toggle(fixture, true);
		expect(get('host-b').contains(get('menu'))).toBe(true);
		expect(get('host-a').querySelector('[role="menu"]')).toBeNull();
	});

	it('can be set from code, for a menu and for its submenu [ngmenu-245, ngmenu-282]', async () => {
		const fixture = TestBed.createComponent(SetFromCodeHost);
		await settle(fixture);
		await toggle(fixture, true);
		expect(get('menu-host').contains(get('menu'))).toBe(true);
		get('submenu-trigger').focus();
		await press(fixture, '{ArrowRight}');
		await until(fixture, () => expect(find('submenu')).not.toBeNull());
		expect(get('submenu-host').contains(get('submenu'))).toBe(true);
		expect(get('menu-host').querySelector('[data-testid="submenu"]')).toBeNull();
	});
});
