import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle } from './brn-navigation-menu-testing.test';

@Component({
	selector: 'brn-test-menu-content',
	imports: [BrnNavigationMenuImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="content" style="padding: 8px; width: 200px">
			<p data-testid="text">Text</p>
			<button data-testid="button">Button</button>
			<a brnNavigationMenuLink href="#link" data-testid="link">Link</a>
			<div brnPopover [modal]="false">
				<button brnPopoverTrigger data-testid="popover-trigger">More</button>
				<div *brnPopoverPortal brnPopoverPopup data-testid="popover">Popover</div>
			</div>
		</div>
	`,
})
class MenuContent {}

@Component({
	imports: [BrnNavigationMenuImports, MenuContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu [defaultValue]="opens()" (valueChange)="values.push($event)">
			<ul brnNavigationMenuList style="list-style: none">
				<li brnNavigationMenuItem value="one">
					<button brnNavigationMenuTrigger data-testid="trigger">One</button>
					<ng-template brnNavigationMenuContent><brn-test-menu-content /></ng-template>
				</li>
			</ul>
			@if (inline()) {
				<brn-navigation-menu-viewport />
			} @else {
				<div *brnNavigationMenuPortal brnNavigationMenuPopup><brn-navigation-menu-viewport /></div>
			}
		</nav>
		<p data-testid="elsewhere" style="position: fixed; right: 0; bottom: 40px">Elsewhere</p>
		<button data-testid="other-button" style="position: fixed; right: 0; bottom: 0">Other</button>
	`,
})
class MenuHost {
	public readonly inline = signal(true);
	public readonly opens = signal<string | null>('one');
	public readonly values: unknown[] = [];
}

@Component({
	imports: [BrnNavigationMenuImports, MenuContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu>
			<ul brnNavigationMenuList style="list-style: none">
				<li brnNavigationMenuItem value="outer">
					<button brnNavigationMenuTrigger data-testid="outer-trigger">Outer</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="outer-content" style="padding: 8px; width: 300px">
							<div brnNavigationMenu defaultValue="one" (valueChange)="inner.push($event)">
								<ul brnNavigationMenuList style="list-style: none">
									<li brnNavigationMenuItem value="one">
										<button brnNavigationMenuTrigger data-testid="trigger">One</button>
										<ng-template brnNavigationMenuContent><brn-test-menu-content /></ng-template>
									</li>
								</ul>
								<brn-navigation-menu-viewport />
							</div>
						</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup><brn-navigation-menu-viewport /></div>
		</nav>
		<p data-testid="elsewhere" style="position: fixed; right: 0; bottom: 0">Elsewhere</p>
	`,
})
class NestedHost {
	public readonly inner: unknown[] = [];
}

describe('BrnNavigationMenu, what dismisses it with and without a popup', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	async function open(inline: boolean): Promise<MenuHost> {
		const menu = TestBed.createComponent(MenuHost);
		fixture = menu;
		menu.componentInstance.inline.set(inline);
		menu.componentInstance.opens.set(inline ? 'one' : null);
		await settle(fixture);
		if (!inline) await click('trigger');
		expect(find('content')).not.toBeNull();
		menu.componentInstance.values.length = 0;
		return menu.componentInstance;
	}

	async function click(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture, 100);
	}

	async function focusFromTo(from: string, to: string): Promise<void> {
		for (const id of [from, to]) {
			get(id).focus();
			await settle(fixture, 100);
		}
	}

	it.each(['text', 'button', 'link', 'elsewhere', 'other-button'])(
		'an inline menu stays open on a press on %s',
		async (target) => {
			const host = await open(true);
			await click(target);
			expect(find('content')).not.toBeNull();
			expect(host.values).toEqual([]);
		},
	);

	it('an inline menu that opened on hover stays open on a press on a button in its content', async () => {
		const host = await open(true);
		await click('trigger');
		await userEvent.unhover(get('trigger'));
		await userEvent.hover(get('trigger'));
		await settle(fixture, 100);
		expect(find('content')).not.toBeNull();
		host.values.length = 0;
		await click('button');
		expect(find('content')).not.toBeNull();
		expect(host.values).toEqual([]);
	});

	it.each([true, false])(
		'a press that opens a popover in its content keeps the menu open, inline: %s',
		async (inline) => {
			const host = await open(inline);
			await click('popover-trigger');
			expect(find('popover')).not.toBeNull();
			expect(find('content')).not.toBeNull();
			expect(host.values).toEqual([]);
		},
	);

	it.each(['trigger', 'button'])('an inline menu stays open on Escape from its %s', async (from) => {
		const host = await open(true);
		get(from).focus();
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 100);
		expect(find('content')).not.toBeNull();
		expect(host.values).toEqual([]);
	});

	it.each(['trigger', 'button'])('an inline menu stays open when the focus leaves its %s', async (from) => {
		const host = await open(true);
		await focusFromTo(from, 'other-button');
		expect(find('content')).not.toBeNull();
		expect(host.values).toEqual([]);
	});

	it.each(['trigger', 'button'])('a menu with a popup closes when the focus leaves its %s', async (from) => {
		const host = await open(false);
		await focusFromTo(from, 'other-button');
		expect(find('content')).toBeNull();
		expect(host.values).toEqual([null]);
	});

	it('an inline menu still closes on a press on its open trigger', async () => {
		const host = await open(true);
		await click('trigger');
		expect(find('content')).toBeNull();
		expect(host.values).toEqual([null]);
	});

	it.each(['elsewhere', 'other-button'])('a menu with a popup closes on a press on %s', async (target) => {
		const host = await open(false);
		await click(target);
		expect(find('content')).toBeNull();
		expect(host.values).toEqual([null]);
	});

	it.each(['text', 'button'])('a menu with a popup stays open on a press on %s in its content', async (target) => {
		await open(false);
		await click(target);
		expect(find('content')).not.toBeNull();
	});

	it('a menu with a popup closes on Escape', async () => {
		const host = await open(false);
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 100);
		expect(find('content')).toBeNull();
		expect(host.values).toEqual([null]);
	});

	describe('for an inline menu in the popup of another', () => {
		let inner: readonly unknown[];

		beforeEach(async () => {
			const nested = TestBed.createComponent(NestedHost);
			fixture = nested;
			inner = nested.componentInstance.inner;
			await settle(fixture);
			await click('outer-trigger');
			expect(find('content')).not.toBeNull();
		});

		it('the first Escape in the inner content closes the outer menu and not the inner one', async () => {
			get('button').focus();
			await userEvent.keyboard('{Escape}');
			await settle(fixture, 100);
			expect(find('outer-content')).toBeNull();
			expect(inner).toEqual([]);
		});

		it.each(['text', 'button'])('a press on %s in the inner content closes neither', async (target) => {
			await click(target);
			expect(find('content')).not.toBeNull();
			expect(find('outer-content')).not.toBeNull();
			expect(inner).toEqual([]);
		});

		it('a press elsewhere closes the outer menu and not the inner one', async () => {
			await click('elsewhere');
			expect(find('outer-content')).toBeNull();
			expect(inner).toEqual([]);
		});
	});
});
