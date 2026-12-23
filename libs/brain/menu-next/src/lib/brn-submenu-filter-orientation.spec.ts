import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';
import { pointedAt } from './brn-submenu-filter-testing.test';

const ITEM = (name: string) => `<div brnMenuItem data-testid="${name}">${name}</div>`;
const PLAIN = `
	<div brnSubmenu>
		<div brnSubmenuTrigger data-testid="more">More</div>
		<div brnMenuPopup *brnMenuPortal data-testid="submenu"><div brnMenuItem data-testid="child">Child</div></div>
	</div>`;
const FILTERABLE = `
	<div brnSubmenu brnMenuFilterProvider>
		<div brnSubmenuTrigger data-testid="more">More</div>
		<div brnMenuPopup *brnMenuPortal data-testid="submenu">
			<input brnMenuInput aria-label="Filter child actions" data-testid="child" />
			<div brnMenuList><div brnMenuItem>Child</div></div>
		</div>
	</div>`;
const plainMenu = (list: string) => `
	<div brnMenu orientation="horizontal" [modal]="false">
		<button brnMenuTrigger data-testid="trigger">Actions</button>
		<div brnMenuPopup *brnMenuPortal data-testid="popup">${list}</div>
	</div>`;
const filterableMenu = (list: string) => `
	<div brnMenu brnMenuFilterProvider orientation="horizontal" [modal]="false">
		<button brnMenuTrigger data-testid="trigger">Actions</button>
		<div brnMenuPopup *brnMenuPortal data-testid="popup">
			<input brnMenuInput aria-label="Filter actions" data-testid="input" />
			<div brnMenuList>${list}</div>
		</div>
	</div>`;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: plainMenu(ITEM('first') + PLAIN + ITEM('last')),
})
class PlainInPlain {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: plainMenu(ITEM('first') + FILTERABLE + ITEM('last')),
})
class FilterableInPlain {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: filterableMenu(ITEM('first') + PLAIN + ITEM('last')),
})
class PlainInFilterable {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: filterableMenu(ITEM('first') + FILTERABLE + ITEM('last')),
})
class FilterableInFilterable {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: filterableMenu(PLAIN + ITEM('middle') + ITEM('last')),
})
class PlainFirst {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: filterableMenu(FILTERABLE + ITEM('middle') + ITEM('last')),
})
class FilterableFirst {}

const highlighted = (id: string) => get(id).hasAttribute('data-highlighted');

async function openWithEnter<T>(host: Type<T>, owner: string): Promise<ComponentFixture<T>> {
	const fixture = TestBed.createComponent(host);
	await settle(fixture);
	get('trigger').focus();
	await press(fixture, '{Enter}');
	await until(fixture, () => expect(focused()).toBe(owner));
	return fixture;
}

async function openSubmenu(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => expect(highlighted('more')).toBe(true));
	await press(fixture, '{ArrowDown}');
	await until(fixture, () => expect(focused()).toBe('child'));
}

describe('a vertical submenu of a horizontal menu', () => {
	it.each([
		['a plain submenu of a plain menu', PlainInPlain, 'first', 'first'],
		['a filterable submenu of a plain menu', FilterableInPlain, 'first', 'first'],
		['a plain submenu of a filterable menu', PlainInFilterable, 'input', 'input'],
		['a filterable submenu of a filterable menu', FilterableInFilterable, 'input', 'input'],
	] as const)(
		'closes with the key along the menu, which moves on from its trigger: %s [menu-382]',
		async (_kind, host, owner, after) => {
			const fixture = await openWithEnter(host, owner);
			await press(fixture, '{ArrowRight}');
			await openSubmenu(fixture);
			await press(fixture, '{ArrowLeft}');
			await until(fixture, () => expect(find('submenu')).toBeNull());
			await settle(fixture);
			expect(highlighted('first')).toBe(true);
			expect(highlighted('more')).toBe(false);
			expect(focused()).toBe(after);
		},
	);

	it.each([
		['a plain', PlainFirst],
		['a filterable', FilterableFirst],
	] as const)(
		'leaves the highlight on its trigger when that is the first item: %s submenu [menu-383]',
		async (_kind, host) => {
			const fixture = await openWithEnter(host, 'input');
			await openSubmenu(fixture);
			await press(fixture, '{ArrowLeft}');
			await until(fixture, () => expect(find('submenu')).toBeNull());
			await settle(fixture);
			expect(focused()).toBe('input');
			expect(pointedAt('input')).toBe('more');
			expect(highlighted('last')).toBe(false);
		},
	);
});
