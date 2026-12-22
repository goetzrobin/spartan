import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnMenu, type BrnMenuFilterChangeDetails, BrnMenuImports } from '../index';
import { field, press, shownItems } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

const EXIT = `
	@keyframes brn-menu-filter-exit { to { opacity: 0; } }
	.exits[data-ending-style] { animation: brn-menu-filter-exit 10s linear forwards !important; }
`;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			brnMenuFilterProvider
			[modal]="false"
			[value]="query()"
			(valueChangeDetails)="proposed($event)"
			(valueChange)="query.set($event)"
			(openChangeDetails)="opened($event)"
		>
			<button brnMenuTrigger data-testid="trigger">Fruit</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup" [class.exits]="exits()">
				<input brnMenuInput aria-label="Filter fruit" data-testid="input" />
				<div brnMenuList data-testid="list" style="height: 40px; overflow: auto">
					<div brnMenuItem>Apple</div>
					<div brnMenuItem>Apricot</div>
					<div brnMenuItem>Banana</div>
					@if (query() !== '') {
						<div brnMenuItem [label]="query()">Create {{ query() }}</div>
					}
				</div>
			</div>
		</div>
		<input data-testid="after" />
	`,
})
class ControlledQueryHost {
	public readonly menu = viewChild.required(BrnMenu);
	public readonly query = signal('');
	public readonly exits = signal(true);
	public readonly keepsQuery = signal(false);
	public readonly staysMounted = signal(false);
	public readonly changed = vi.fn<(value: string, reason: string) => void>();

	public proposed(details: BrnMenuFilterChangeDetails): void {
		this.changed(details.value, details.reason);
		if (this.keepsQuery() && details.reason === 'popup-close') details.cancel();
	}

	public opened(details: BrnPopoverChangeDetails): void {
		if (this.staysMounted()) details.preventUnmountOnClose();
	}
}

describe('closing a filterable menu with a query', () => {
	let fixture: ComponentFixture<ControlledQueryHost>;
	let host: ControlledQueryHost;
	let style: HTMLStyleElement;

	beforeEach(async () => {
		style = document.head.appendChild(document.createElement('style'));
		style.textContent = EXIT;
		fixture = TestBed.createComponent(ControlledQueryHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
		style.remove();
	});

	async function openAndType(text: string): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(focused()).toBe('input'));
		await press(fixture, text);
	}

	async function closeWithEscape(): Promise<void> {
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
		await settle(fixture);
	}

	it('keeps an item rendered from the controlled query while the popup animates out [menu-299]', async () => {
		await openAndType('ap');
		expect(shownItems()).toEqual(['Apple', 'Apricot', 'Create ap']);
		await closeWithEscape();
		expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		expect(shownItems()).toEqual(['Apple', 'Apricot', 'Create ap']);
		expect(field().value).toBe('ap');
	});

	it('ignores text typed while the popup animates out', async () => {
		await openAndType('ap');
		await closeWithEscape();
		host.changed.mockClear();
		field().value = 'apx';
		field().dispatchEvent(new InputEvent('input', { bubbles: true }));
		await settle(fixture);
		expect(host.changed).not.toHaveBeenCalled();
		expect(field().value).toBe('ap');
	});

	it('resets the query when the popup reopens before its exit transition completes [menu-300]', async () => {
		await openAndType('ap');
		host.changed.mockClear();
		await closeWithEscape();
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(field().value).toBe(''));
		expect(get('popup').hasAttribute('data-open')).toBe(true);
		expect(shownItems()).toEqual(['Apple', 'Apricot', 'Banana']);
		expect(host.changed).toHaveBeenCalledExactlyOnceWith('', 'popup-close');
	});

	it('keeps the query until a popup that prevented unmounting is unmounted [menu-301]', async () => {
		host.exits.set(false);
		host.staysMounted.set(true);
		await openAndType('ap');
		await closeWithEscape();
		expect(field().value).toBe('ap');
		expect(shownItems()).toEqual(['Apple', 'Apricot', 'Create ap']);
		expect(host.changed).not.toHaveBeenCalledWith('', 'popup-close');

		host.menu().api.unmount();

		await until(fixture, () => expect(find('popup')).toBeNull());
		await settle(fixture);
		expect(host.changed).toHaveBeenLastCalledWith('', 'popup-close');
	});

	it('resets the query when the menu is removed while it closes [menu-302]', async () => {
		await openAndType('ap');
		host.changed.mockClear();
		await closeWithEscape();
		fixture.destroy();
		expect(host.changed).toHaveBeenCalledExactlyOnceWith('', 'popup-close');
	});

	it('resets the input value once when the popup closes [menu-234]', async () => {
		host.exits.set(false);
		await openAndType('ap');
		host.changed.mockClear();
		await closeWithEscape();
		await until(fixture, () => expect(find('popup')).toBeNull());
		await settle(fixture);
		expect(host.changed).toHaveBeenCalledExactlyOnceWith('', 'popup-close');
	});

	it('keeps the query when the popup-close reset is canceled [menu-278]', async () => {
		host.exits.set(false);
		host.keepsQuery.set(true);
		await openAndType('ban');
		await closeWithEscape();
		await until(fixture, () => expect(find('popup')).toBeNull());

		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(focused()).toBe('input'));
		await settle(fixture);
		expect(field().value).toBe('ban');
		expect(shownItems()).toEqual(['Banana', 'Create ban']);
	});

	it('closes on Escape even with a query typed [menu-328]', async () => {
		host.exits.set(false);
		await openAndType('ap');
		await closeWithEscape();
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(focused()).toBe('trigger');
	});

	it('moves focus past the menu when tabbing from the input [menu-216]', async () => {
		host.exits.set(false);
		await openAndType('ap');
		await userEvent.keyboard('{Tab}');
		await until(fixture, () => expect(focused()).toBe('after'));
		await until(fixture, () => expect(find('popup')).toBeNull());
	});

	it('closes and returns focus to the trigger on Shift+Tab from the input [menu-329]', async () => {
		host.exits.set(false);
		await openAndType('ap');
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(focused()).toBe('trigger');
	});
});
