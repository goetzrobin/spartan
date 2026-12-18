import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, hover, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="rename" [closeOnClick]="false">
					Rename
					<input data-testid="name" aria-label="Name" />
					<button type="button" data-testid="apply">Apply</button>
				</div>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="recent" [delay]="0">Recent</div>
					<div brnMenuPopup *brnMenuPortal data-testid="recent-menu">
						<button brnMenuItem>Notes</button>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class InnerControlHost {}

describe('BrnMenuItem focus on a control inside the item', () => {
	let fixture: ComponentFixture<InnerControlHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(InnerControlHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('releases the open submenu when focus moves to a control inside a sibling item', async () => {
		hover(get('recent'));
		await until(fixture, () => expect(find('recent-menu')).not.toBeNull());

		get('name').focus();

		await until(fixture, () => expect(find('recent-menu')).toBeNull());
		expect(focused()).toBe('name');
		expect(get('rename').hasAttribute('data-highlighted')).toBe(true);
		expect(get('menu').hasAttribute('data-open')).toBe(true);
	});

	it('keeps the item highlighted while focus moves between its own controls, and clears it when focus leaves', async () => {
		get('name').focus();
		await until(fixture, () => expect(get('rename').hasAttribute('data-highlighted')).toBe(true));

		get('apply').focus();
		await settle(fixture);
		expect(get('rename').hasAttribute('data-highlighted')).toBe(true);

		get('recent').focus();
		await until(fixture, () => expect(get('rename').hasAttribute('data-highlighted')).toBe(false));
		expect(get('recent').hasAttribute('data-highlighted')).toBe(true);
	});
});
