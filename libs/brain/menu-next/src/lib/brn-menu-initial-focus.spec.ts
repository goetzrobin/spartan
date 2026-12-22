import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnInitialFocus } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

type Opened = Parameters<Extract<BrnInitialFocus, (...args: never[]) => unknown>>[0];

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal [initialFocus]="initialFocus" data-testid="popup">
				<input data-testid="inside-1" />
				<input data-testid="inside-2" />
				<div brnMenuItem data-testid="item">Item</div>
				<div brnSubmenu>
					<div brnSubmenuTrigger data-testid="sub-trigger">More</div>
					<div brnMenuPopup *brnMenuPortal [initialFocus]="submenuFocus" data-testid="submenu">
						<div brnMenuItem data-testid="sub-item">Sub item</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class InitialFocusHost {
	public initialFocus: BrnInitialFocus | undefined = undefined;
	public submenuFocus: BrnInitialFocus | undefined = undefined;
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal [initialFocus]="second" data-testid="popup">
				<input data-testid="inside-1" />
				<input #second data-testid="inside-2" />
			</div>
		</div>
	`,
})
class ElementFocusHost {}

function tap(target: Element): void {
	const init = { bubbles: true, cancelable: true, composed: true, button: 0 };
	target.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerType: 'touch' }));
	target.dispatchEvent(new PointerEvent('pointerup', { ...init, pointerType: 'touch' }));
	target.dispatchEvent(new MouseEvent('click', { ...init, detail: 1 }));
}

describe('BrnMenuPopup initialFocus', () => {
	let fixture: ComponentFixture<InitialFocusHost>;

	async function render(set: (host: InitialFocusHost) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(InitialFocusHost);
		set(fixture.componentInstance);
		await settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	async function openWithMouse(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		await settle(fixture);
	}

	it.each([
		{ value: 'undefined', initialFocus: undefined },
		{ value: 'null', initialFocus: null },
	])('focuses the popup of a root menu when it is not set ($value)', async ({ initialFocus }) => {
		await render((host) => {
			host.initialFocus = initialFocus;
		});
		await openWithMouse();
		expect(focused()).toBe('popup');
	});

	it('focuses the first focusable element when `true`', async () => {
		await render((host) => {
			host.initialFocus = true;
		});
		await openWithMouse();
		expect(focused()).toBe('inside-1');
	});

	it('does not move focus when `false`', async () => {
		await render((host) => {
			host.initialFocus = false;
		});
		await openWithMouse();
		expect(focused()).toBe('trigger');
	});

	it.each([
		{ name: 'an element', returns: () => get('inside-2'), focuses: 'inside-2' },
		{ name: 'true', returns: () => true, focuses: 'inside-1' },
		{ name: 'null', returns: () => null, focuses: 'inside-1' },
		{ name: 'false', returns: () => false, focuses: 'trigger' },
		{ name: 'undefined', returns: () => undefined, focuses: 'trigger' },
	])('focuses the right element when a function returns $name', async ({ returns, focuses }) => {
		const calls: Opened[] = [];
		await render((host) => {
			host.initialFocus = (input) => {
				calls.push(input);
				return returns();
			};
		});
		await openWithMouse();
		expect(focused()).toBe(focuses);
		expect(calls).toEqual(['mouse']);
	});

	it.each([
		{ value: 'false', initialFocus: () => false },
		{ value: 'an element', initialFocus: () => get('inside-2') },
	])('gives a keyboard opening to the first item, over an initialFocus of $value', async ({ initialFocus }) => {
		await render((host) => {
			host.initialFocus = initialFocus;
		});
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(focused()).toBe('item'));
	});

	it.each([
		{ value: undefined, focuses: 'popup' },
		{ value: true, focuses: 'submenu' },
	])('moves focus into a tapped submenu only when it is asked to ($value)', async ({ value, focuses }) => {
		await render((host) => {
			host.submenuFocus = value;
		});
		await openWithMouse();
		tap(get('sub-trigger'));
		await until(fixture, () => expect(find('submenu')).not.toBeNull());
		await settle(fixture);
		expect(focused()).toBe(focuses);
	});
});

it.each([
	{ by: 'a press', open: () => userEvent.click(get('trigger')) },
	{
		by: 'a key, in a popup without items',
		open: () => {
			get('trigger').focus();
			return userEvent.keyboard('{ArrowDown}');
		},
	},
])('focuses the element a brnMenuPopup gets as its initialFocus when it opens by $by', async ({ open }) => {
	const fixture = TestBed.createComponent(ElementFocusHost);
	await settle(fixture);
	await open();
	await until(fixture, () => expect(find('popup')).not.toBeNull());
	await settle(fixture, 50);
	expect(focused()).toBe('inside-2');
	fixture.destroy();
});
