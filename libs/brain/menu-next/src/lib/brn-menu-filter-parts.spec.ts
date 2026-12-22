import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnMenuHighlightDetails, BrnMenuImports, createBrnMenuHandle } from '../index';
import { field, press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnMenuTrigger id="fruit-trigger" [handle]="handle" data-testid="first">Fruit</button>
		<button brnMenuTrigger [handle]="handle" data-testid="second">More fruit</button>
		<div brnMenu brnMenuFilter [handle]="handle" [modal]="false" (itemHighlighted)="highlighted($event)">
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter fruit" data-testid="input" />
				<div brnMenuList data-testid="list"><div brnMenuItem data-testid="apple">Apple</div></div>
				<div brnMenuEmpty data-testid="empty">No fruit found</div>
			</div>
		</div>
	`,
})
class DetachedHost {
	public readonly handle = createBrnMenuHandle();
	public readonly highlighted = vi.fn<(details: BrnMenuHighlightDetails) => void>();
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilter defaultOpen [modal]="false">
			<button brnMenuTrigger data-testid="trigger" [id]="triggerId()">Fruit</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup" [id]="popupId()">
				<input brnMenuInput aria-label="Filter fruit" data-testid="input" />
				<div brnMenuList data-testid="list" [id]="listId()"><div brnMenuItem data-testid="apple">Apple</div></div>
			</div>
		</div>
	`,
})
class IdsHost {
	public readonly triggerId = signal<string | undefined>(undefined);
	public readonly popupId = signal<string | undefined>('first-popup');
	public readonly listId = signal<string | undefined>('first-list');
}

describe('the parts of a filterable menu', () => {
	describe('a detached trigger', () => {
		let fixture: ComponentFixture<DetachedHost>;

		beforeEach(async () => {
			fixture = TestBed.createComponent(DetachedHost);
			await settle(fixture);
		});

		async function open(): Promise<void> {
			await userEvent.click(get('first'));
			await until(fixture, () => expect(focused()).toBe('input'));
		}

		it('announces a dialog and opens the menu with the focus on its input [menu-169, menu-317]', async () => {
			expect(get('first').getAttribute('aria-haspopup')).toBe('dialog');
			expect(find('list')).toBeNull();
			await open();
			expect(get('apple').checkVisibility()).toBe(true);
		});

		it('names the popup and the list, and shows Empty once nothing matches [menu-238]', async () => {
			await open();
			expect(get('popup').getAttribute('role')).toBe('dialog');
			expect(get('first').getAttribute('aria-controls')).toBe(get('popup').id);
			expect(get('popup').getAttribute('aria-labelledby')).toBe('fruit-trigger');
			expect(get('list').getAttribute('aria-labelledby')).toBe('fruit-trigger');
			expect(get('empty').textContent).toBe('');
			await press(fixture, 'zz');
			expect(get('empty').textContent).toBe('No fruit found');
		});

		it('does not highlight an item when another one receives focus [menu-318]', async () => {
			await open();
			fixture.componentInstance.highlighted.mockClear();
			get('second').focus();
			await settle(fixture);
			expect(field().hasAttribute('aria-activedescendant')).toBe(false);
			expect(get('apple').hasAttribute('data-highlighted')).toBe(false);
			expect(fixture.componentInstance.highlighted).not.toHaveBeenCalled();
		});
	});

	describe('ids', () => {
		let fixture: ComponentFixture<IdsHost>;

		async function render(triggerId?: string): Promise<void> {
			fixture = TestBed.createComponent(IdsHost);
			fixture.componentInstance.triggerId.set(triggerId);
			await settle(fixture);
			await until(fixture, () => expect(focused()).toBe('input'));
		}

		it('labels the popup and the list with the id the app gave the trigger [menu-239]', async () => {
			await render('custom-trigger');
			await press(fixture, '{Escape}');
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(focused()).toBe('input'));
			expect(get('popup').getAttribute('aria-labelledby')).toBe('custom-trigger');
			expect(get('list').getAttribute('aria-labelledby')).toBe('custom-trigger');
		});

		it('names neither the popup nor the list after a trigger with an empty id [menu-316]', async () => {
			await render('');
			await press(fixture, '{Escape}');
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(focused()).toBe('input'));
			expect(get('trigger').id).toBe('');
			expect(get('popup').hasAttribute('aria-labelledby')).toBe(false);
			expect(get('list').hasAttribute('aria-labelledby')).toBe(false);
		});

		it('keeps the relationships when the ids change [menu-765]', async () => {
			await render();
			expect(get('trigger').getAttribute('aria-controls')).toBe('first-popup');
			fixture.componentInstance.popupId.set('second-popup');
			fixture.componentInstance.listId.set('second-list');
			await settle(fixture);
			expect(get('popup').id).toBe('second-popup');
			expect(get('trigger').getAttribute('aria-controls')).toBe('second-popup');
			expect(get('list').id).toBe('second-list');
			expect(field().getAttribute('aria-controls')).toBe('second-list');
		});

		it('returns to the generated ids when the app takes its own away [menu-240, menu-766]', async () => {
			await render();
			fixture.componentInstance.popupId.set(undefined);
			fixture.componentInstance.listId.set(undefined);
			await settle(fixture);
			for (const part of ['popup', 'list']) {
				expect(get(part).id).not.toBe('');
				expect(get(part).id).not.toMatch(/^first-/);
			}
			expect(get('trigger').getAttribute('aria-controls')).toBe(get('popup').id);
			expect(field().getAttribute('aria-controls')).toBe(get('list').id);
			expect(get('apple').id).not.toBe('');
		});
	});

	it('renders the expected markup and relationships [menu-760]', async () => {
		const fixture = TestBed.createComponent(DetachedHost);
		await settle(fixture);
		await userEvent.click(get('first'));
		await until(fixture, () => expect(focused()).toBe('input'));
		const expected = {
			type: 'text',
			role: 'searchbox',
			inputmode: 'search',
			autocomplete: 'off',
			spellcheck: 'false',
			autocorrect: 'off',
			autocapitalize: 'none',
			enterkeyhint: null,
			'aria-expanded': null,
			'aria-activedescendant': null,
			'aria-controls': get('list').id,
		};
		for (const [name, value] of Object.entries(expected)) expect(field().getAttribute(name), name).toBe(value);
		expect(field().id).not.toBe('');
		expect(get('list').id).not.toBe('');
		expect(get('list').getAttribute('tabindex')).toBe('-1');
		expect(get('list').getAttribute('role')).toBe('menu');
	});
});
