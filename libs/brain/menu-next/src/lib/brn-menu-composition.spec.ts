import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle } from './brn-menu-testing';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 150px">
			<div brnMenu [modal]="false" [side]="side()">
				<button brnMenuTrigger data-testid="trigger">Edit</button>
				<div brnMenuContent *brnMenuPortal data-testid="menu" style="min-width: 120px">
					<div brnMenuItem data-testid="cut" (click)="clicks.push('cut')">Cut</div>
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger data-testid="more" [delay]="0">More</div>
						<div brnMenuContent *brnMenuPortal data-testid="submenu" style="min-width: 120px">
							<div
								brnMenuCheckboxItem
								label="Wrap"
								data-testid="wrap"
								[checked]="wrap()"
								(checkedChange)="checkedChanges.push($event); roundTrip() && wrap.set($event)"
							>
								<span brnMenuCheckboxItemIndicator data-testid="wrap-indicator">✓</span>
								Wrap
							</div>
							<div brnMenuItem data-testid="stay" [closeOnClick]="false" (click)="clicks.push('stay')">Stay</div>
							<div brnMenuItem data-testid="paste" (click)="clicks.push('paste')">Paste</div>
							<div
								brnMenuRadioGroup
								data-testid="sizes"
								[value]="size()"
								(valueChange)="valueChanges.push($event); roundTrip() && size.set($event)"
							>
								<div brnMenuRadioItem value="small" data-testid="small">
									<span brnMenuRadioItemIndicator data-testid="small-indicator">•</span>
									Small
								</div>
								<div brnMenuRadioItem value="large" data-testid="large">
									<span brnMenuRadioItemIndicator data-testid="large-indicator">•</span>
									Large
								</div>
								<div brnMenuRadioItem value="huge" data-testid="huge" closeOnClick>Huge</div>
							</div>
						</div>
					</ng-container>
				</div>
			</div>
		</div>
	`,
})
class CompositionHost {
	public readonly side = signal<'top' | 'bottom'>('bottom');
	public readonly roundTrip = signal(true);
	public readonly wrap = signal(false);
	public readonly size = signal('small');
	public readonly clicks: string[] = [];
	public readonly checkedChanges: boolean[] = [];
	public readonly valueChanges: unknown[] = [];
}

describe('BrnMenu items inside a submenu', () => {
	let fixture: ComponentFixture<CompositionHost>;
	let host: CompositionHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(CompositionHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	async function openRootWithMouse(): Promise<void> {
		await userEvent.click(get('trigger'));
		await settle(fixture);
	}

	async function openSubmenu(): Promise<void> {
		get('trigger').focus();
		await press('{Enter}');
		await press('{ArrowDown}');
		await press('{ArrowRight}');
		expect(focused()).toBe('wrap');
	}

	function bothOpen(): boolean {
		return get('menu').hasAttribute('data-open') && get('submenu').hasAttribute('data-open');
	}

	it('marks the indicator checked once the checkbox item is checked [ngmenu-104]', async () => {
		await openSubmenu();
		expect(get('wrap-indicator').hasAttribute('data-checked')).toBe(false);
		await userEvent.click(get('wrap'));
		await settle(fixture);
		expect(get('wrap-indicator').hasAttribute('data-checked')).toBe(true);
	});

	it('toggles a checkbox item in a submenu on a click and keeps both menus open [ngmenu-105, ngmenu-106]', async () => {
		await openSubmenu();
		expect(get('wrap').getAttribute('aria-checked')).toBe('false');
		await userEvent.click(get('wrap'));
		await settle(fixture);
		expect(get('wrap').getAttribute('aria-checked')).toBe('true');
		expect(host.wrap()).toBe(true);
		expect(bothOpen()).toBe(true);
		expect(get('more').hasAttribute('data-popup-open')).toBe(true);
	});

	it('toggles a checkbox item in a submenu with Enter and keeps both menus open [ngmenu-108]', async () => {
		await openSubmenu();
		await press('{Enter}');
		expect(get('wrap').getAttribute('aria-checked')).toBe('true');
		expect(bothOpen()).toBe(true);
	});

	it('closes every menu when an ordinary item in a submenu is activated with Enter [ngmenu-109, ngmenu-198]', async () => {
		await openSubmenu();
		await press('{ArrowDown}{ArrowDown}');
		expect(focused()).toBe('paste');
		await press('{Enter}');
		await settle(fixture, 30);
		expect(host.clicks).toEqual(['paste']);
		expect(find('submenu')).toBeNull();
		expect(find('menu')).toBeNull();
		expect(focused()).toBe('trigger');
	});

	it('closes only the submenu on ArrowLeft from a checkbox item [ngmenu-111]', async () => {
		await openSubmenu();
		await press('{ArrowLeft}');
		expect(find('submenu')).toBeNull();
		expect(get('menu').hasAttribute('data-open')).toBe(true);
		expect(focused()).toBe('more');
	});

	it('emits a change but keeps the checkbox and radio items as bound when the owner does not write it back [ngmenu-112, ngmenu-134]', async () => {
		host.roundTrip.set(false);
		await openSubmenu();
		await userEvent.click(get('wrap'));
		await userEvent.click(get('large'));
		await settle(fixture);
		expect(host.checkedChanges).toEqual([true]);
		expect(host.valueChanges).toEqual(['large']);
		expect(get('wrap').getAttribute('aria-checked')).toBe('false');
		expect(get('small').getAttribute('aria-checked')).toBe('true');
		expect(get('large').getAttribute('aria-checked')).toBe('false');
	});

	it('closes every menu on a click on an ordinary item, next to radio items that keep it open [ngmenu-129]', async () => {
		await openSubmenu();
		await userEvent.click(get('large'));
		await settle(fixture);
		expect(bothOpen()).toBe(true);
		await userEvent.click(get('paste'));
		await settle(fixture, 30);
		expect(find('menu')).toBeNull();
	});

	it('marks only the indicator of the selected radio item [ngmenu-131]', async () => {
		await openSubmenu();
		expect(get('small-indicator').hasAttribute('data-checked')).toBe(true);
		expect(get('large-indicator').hidden).toBe(true);
		await userEvent.click(get('large'));
		await settle(fixture);
		expect(get('large-indicator').hasAttribute('data-checked')).toBe(true);
		expect(get('large-indicator').hidden).toBe(false);
		expect(get('small-indicator').hidden).toBe(true);
	});

	it.each(['{Enter}', ' '])(
		'selects the highlighted radio item with %s and keeps the menu open [menu-494, ngmenu-160, ngmenu-166]',
		async (key) => {
			await openSubmenu();
			await press('{End}{ArrowUp}');
			expect(focused()).toBe('large');
			await press(key);
			expect(host.size()).toBe('large');
			expect(get('large').getAttribute('aria-checked')).toBe('true');
			expect(bothOpen()).toBe(true);
		},
	);

	it('closes the menu when a radio item with closeOnClick is clicked [menu-499]', async () => {
		await openSubmenu();
		await userEvent.click(get('huge'));
		await settle(fixture, 30);
		expect(host.size()).toBe('huge');
		expect(find('menu')).toBeNull();
	});

	it('does not select a radio item or toggle a checkbox item with Space while typing [menu-138, menu-495]', async () => {
		await openSubmenu();
		await press('h');
		expect(focused()).toBe('huge');
		await press(' ');
		expect(host.valueChanges).toEqual([]);
		expect(bothOpen()).toBe(true);
		await press('{Home}');
		await new Promise((resolve) => setTimeout(resolve, 600));
		await press('w');
		expect(focused()).toBe('wrap');
		await press(' ');
		expect(host.checkedChanges).toEqual([]);
		expect(get('wrap').getAttribute('aria-checked')).toBe('false');
	});

	it('keeps the menus open when an item with closeOnClick off is activated with Enter [ngmenu-221]', async () => {
		await openSubmenu();
		await press('{ArrowDown}{Enter}');
		expect(host.clicks).toEqual(['stay']);
		expect(bothOpen()).toBe(true);
	});

	it('closes the whole chain when the root trigger is clicked again [ngmenu-269]', async () => {
		await openSubmenu();
		await userEvent.click(get('trigger'));
		await settle(fixture, 30);
		expect(find('submenu')).toBeNull();
		expect(find('menu')).toBeNull();
	});

	it('does not close a menu below the trigger on ArrowUp [ngmenu-191]', async () => {
		await openRootWithMouse();
		await press('{ArrowUp}');
		expect(get('menu').getAttribute('data-side')).toBe('bottom');
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	});

	it('does not close a menu above the trigger on ArrowDown [ngmenu-192]', async () => {
		host.side.set('top');
		await settle(fixture);
		await openRootWithMouse();
		await press('{ArrowDown}');
		expect(get('menu').getAttribute('data-side')).toBe('top');
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<div brnMenuCheckboxItem data-testid="settings">Settings</div>
			</div>
		</div>
	`,
})
class SingleCheckboxHost {}

describe('BrnMenu checkbox item and typeahead', () => {
	it('toggles with Space after closing during typeahead and reopening [menu-137]', async () => {
		const fixture = TestBed.createComponent(SingleCheckboxHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(focused()).toBe('settings');
		await userEvent.keyboard('s{Escape}');
		await settle(fixture);
		expect(focused()).toBe('trigger');
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(focused()).toBe('settings');
		expect(get('settings').getAttribute('aria-checked')).toBe('false');
		await userEvent.keyboard(' ');
		await settle(fixture);
		expect(get('settings').getAttribute('aria-checked')).toBe('true');
		fixture.destroy();
	});
});
