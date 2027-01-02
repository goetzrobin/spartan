import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { focused, get, pointer, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [open]="true" [modal]="false">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup" style="padding: 20px">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<div brnMenuList data-testid="list" style="padding: 20px">
					<div brnMenuGroup>
						<div brnMenuGroupLabel data-testid="label">Fruit</div>
						<div brnMenuItem>Apple</div>
					</div>
					<button data-testid="extra">Edit the list</button>
				</div>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
class ListHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<div brnMenuItem>Apple</div>
			</div>
		</div>
	`,
})
class ListlessHost {}

describe('the focus after a press in the popup of a filterable menu', () => {
	let fixture: ComponentFixture<ListHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ListHost);
		await settle(fixture);
		await until(fixture, () => expect(focused()).toBe('input'));
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('stays in the input for a press on a label in the list [menu-691]', async () => {
		await userEvent.click(get('label'));
		await settle(fixture);
		expect(focused()).toBe('input');
	});

	it('stays in the input for a touch, whose mousedown comes after the finger is up [menu-692]', async () => {
		pointer('pointerdown', get('label'), undefined, null, 'touch');
		pointer('pointerup', get('label'), undefined, null, 'touch');
		await settle(fixture, 20);
		const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
		get('label').dispatchEvent(down);
		expect(down.defaultPrevented).toBe(true);
		expect(focused()).toBe('input');
	});

	it('stays in the input for a press on the list and on the edge of the popup [menu-761]', async () => {
		await userEvent.click(get('list'), { position: { x: 5, y: 5 } });
		expect(focused()).toBe('input');
		await userEvent.click(get('popup'), { position: { x: 5, y: 5 } });
		await settle(fixture);
		expect(focused()).toBe('input');
	});

	it('goes to the input when the mouse enters the popup, or the popup itself gets it [menu-762]', async () => {
		get('outside').focus();
		await userEvent.hover(get('popup'), { position: { x: 5, y: 5 } });
		await settle(fixture);
		expect(focused()).toBe('input');
		get('outside').focus();
		get('popup').focus();
		expect(focused()).toBe('input');
	});

	it('goes to the list when a screen reader moves it there [menu-693]', async () => {
		get('list').focus();
		await settle(fixture);
		expect(focused()).toBe('list');
	});

	it('stays on the list when the input did not have it [menu-694]', async () => {
		get('input').blur();
		get('list').focus();
		await settle(fixture);
		expect(focused()).toBe('list');
	});

	it('goes to another control in the list that is pressed', async () => {
		await userEvent.click(get('extra'));
		await settle(fixture);
		expect(focused()).toBe('extra');
	});
});

it('keeps the focus on the popup after a touch opening without a list, so no keyboard opens', async () => {
	const fixture = TestBed.createComponent(ListlessHost);
	await settle(fixture);
	const finger = { bubbles: true, pointerType: 'touch', width: 20, height: 20, pressure: 0.5 };
	get('trigger').dispatchEvent(new PointerEvent('pointerdown', finger));
	get('trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await until(fixture, () => expect(focused()).toBe('popup'));
	await settle(fixture, 50);
	expect(focused()).toBe('popup');
	fixture.destroy();
});
