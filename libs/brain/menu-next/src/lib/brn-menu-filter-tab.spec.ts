import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { pressWithScreenReader } from './brn-menu-root-a-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [defaultOpen]="defaultOpen()" [modal]="modal()" [defaultValue]="defaultValue()">
			<button brnMenuTrigger [openOnHover]="openOnHover()" [delay]="0" data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<button brnMenuClear aria-label="Clear query" data-testid="clear">x</button>
				<div brnMenuList data-testid="list">
					<div brnMenuItem>Rename</div>
					<div brnMenuItem>Delete</div>
				</div>
			</div>
		</div>
		<input data-testid="after" />
	`,
})
class FocusMenuHost {
	public readonly defaultOpen = signal(true);
	public readonly modal = signal(true);
	public readonly openOnHover = signal(false);
	public readonly defaultValue = signal('');
}

const hiddenFromAssistiveTechnology = (element: Element) => element.closest('[aria-hidden="true"], [inert]') !== null;

describe('leaving a filterable menu with Tab', () => {
	let fixture: ComponentFixture<FocusMenuHost>;

	async function render(setUp: (host: FocusMenuHost) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(FocusMenuHost);
		setUp(fixture.componentInstance);
		await settle(fixture);
	}

	async function renderOpen(setUp?: (host: FocusMenuHost) => void): Promise<void> {
		await render(setUp);
		await until(fixture, () => expect(focused()).toBe('input'));
	}

	async function tabOut(): Promise<void> {
		await press(fixture, '{Tab}');
		await until(fixture, () => expect(focused()).toBe('after'));
		await until(fixture, () => expect(find('popup')).toBeNull());
	}

	it.each([
		['the pointer opened on hover [menu-186]', () => userEvent.hover(get('trigger'))],
		['a screen reader opened [menu-187]', () => pressWithScreenReader(get('trigger'))],
	])('does not trap the focus of a modal popup %s', async (_, open) => {
		await render((host) => {
			host.defaultOpen.set(false);
			host.openOnHover.set(true);
		});
		await open();
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		await settle(fixture);
		expect(hiddenFromAssistiveTechnology(get('after'))).toBe(false);
	});

	it('leaves a modal popup and closes it [menu-188]', async () => {
		await renderOpen();
		expect(hiddenFromAssistiveTechnology(get('after'))).toBe(false);
		await tabOut();
	});

	it('skips the clear button [menu-189]', async () => {
		await renderOpen((host) => {
			host.defaultValue.set('re');
		});
		expect(get('clear').checkVisibility()).toBe(true);
		expect(get('clear').getAttribute('tabindex')).toBe('-1');
		await tabOut();
	});

	it('returns the focus to the trigger on Escape [menu-190]', async () => {
		await renderOpen();
		await press(fixture, '{Escape}');
		await until(fixture, () => expect(find('popup')).toBeNull());
		await until(fixture, () => expect(focused()).toBe('trigger'));
	});

	it('leaves a popup that is not modal [menu-191]', async () => {
		await renderOpen((host) => {
			host.modal.set(false);
		});
		expect(hiddenFromAssistiveTechnology(get('after'))).toBe(false);
		await tabOut();
	});

	it('does not trap a menu opened by touch [menu-192]', async () => {
		await render((host) => {
			host.defaultOpen.set(false);
		});
		const finger = { bubbles: true, pointerType: 'touch', width: 20, height: 20, pressure: 0.5 };
		get('trigger').dispatchEvent(new PointerEvent('pointerdown', finger));
		get('trigger').dispatchEvent(new PointerEvent('pointerup', finger));
		get('trigger').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		await settle(fixture);
		expect(hiddenFromAssistiveTechnology(get('after'))).toBe(false);
		get('after').focus();
		expect(focused()).toBe('after');
	});

	it('goes back into the trigger on Shift+Tab from a modal popup', async () => {
		await renderOpen();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(focused()).toBe('trigger');
	});
});
