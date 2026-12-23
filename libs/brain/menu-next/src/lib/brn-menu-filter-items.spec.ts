import { ChangeDetectionStrategy, Component, type Type, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { activeItem, field, press, renderFilterMenu, shownItems } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [defaultOpen]="true" [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<label for="action-filter">Filter actions</label>
				<input brnMenuInput id="action-filter" data-testid="input" />
				<div brnMenuList data-testid="list" [id]="listId()">
					<div brnMenuGroup data-testid="empty-group"><div brnMenuGroupLabel>Empty section</div></div>
					<div brnMenuGroup data-testid="fruit-group">
						<div brnMenuGroupLabel>Fruit</div>
						<div brnMenuItem label="Apple" data-testid="labelled" [closeOnClick]="closes()" (click)="clicked($event)">
							Fruit one
						</div>
						<div brnMenuItem disabled data-testid="disabled" (click)="clicked($event)">Banana</div>
					</div>
					<div brnMenuCheckboxItem [defaultChecked]="true" data-testid="checkbox">Show details</div>
					<div brnMenuRadioGroup data-testid="radio-group">
						<div brnMenuRadioItem value="cherry" data-testid="radio">Cherry</div>
					</div>
					<a brnMenuItem href="#date" data-testid="link" [closeOnClick]="closes()" (click)="clicked($event)">Date</a>
				</div>
			</div>
		</div>
	`,
})
class ItemKindsHost {
	public readonly closes = signal<boolean | undefined>(undefined);
	public readonly listId = signal<string | undefined>(undefined);
	public readonly clicked = vi.fn<(event: MouseEvent) => void>((event) => {
		event.preventDefault();
	});
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [open]="true" [modal]="false">
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter" data-testid="input" />
				<div brnMenuEmpty data-testid="empty">No actions found</div>
				<div brnMenuList data-testid="list"></div>
			</div>
		</div>
	`,
})
class NoItemsHost {}

const visible = (id: string) => get(id).checkVisibility();

describe('the items of a filterable menu', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function render<Host>(type: Type<Host>): Promise<Host> {
		const created = TestBed.createComponent(type);
		fixture = created;
		await settle(fixture);
		await until(fixture, () => expect(focused()).toBe('input'));
		return created.componentInstance;
	}

	async function query(text: string): Promise<void> {
		await userEvent.clear(field());
		await press(fixture, text);
	}

	describe('text', () => {
		it('shows an item again after it was filtered out [menu-274, menu-352, menu-353]', async () => {
			fixture = await renderFilterMenu();
			await query('del');
			expect(shownItems()).toEqual(['Delete']);
			await query('ren');
			expect(shownItems()).toEqual(['Rename']);
		});

		it('re-filters an item whose rendered text changes while it is hidden [menu-281, menu-354, menu-356]', async () => {
			const menu = await renderFilterMenu((host) => host.items.set(['Archive', 'Delete']));
			fixture = menu;
			await query('rename');
			expect(shownItems()).toEqual([]);
			menu.componentInstance.items.set(['Rename', 'Delete']);
			await until(fixture, () => expect(shownItems()).toEqual(['Rename']));
		});

		it('matches text that changed after the item registered, and no longer the old one [menu-350, menu-351, menu-355]', async () => {
			const menu = await renderFilterMenu((host) => host.items.set(['Loading', 'Delete']));
			fixture = menu;
			menu.componentInstance.items.set(['Rename', 'Delete']);
			await settle(fixture);
			await query('rename');
			expect(shownItems()).toEqual(['Rename']);
			await query('loading');
			expect(shownItems()).toEqual([]);
		});

		it('filters open items again for each locale the app sets [menu-782]', async () => {
			const menu = await renderFilterMenu((host) => {
				host.items.set(['Räume', 'Delete']);
				host.locale.set('en');
			});
			fixture = menu;
			await query('raum');
			expect(shownItems()).toEqual(['Räume']);
			menu.componentInstance.locale.set('sv');
			await until(fixture, () => expect(shownItems()).toEqual([]));
			menu.componentInstance.locale.set('en');
			await until(fixture, () => expect(shownItems()).toEqual(['Räume']));
		});

		it('leaves an empty menu once the last item goes away [menu-787]', async () => {
			const menu = await renderFilterMenu();
			fixture = menu;
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Rename');
			expect(get('empty').textContent.trim()).toBe('');
			menu.componentInstance.items.set([]);
			await until(fixture, () => expect(get('empty').textContent.trim()).toBe('No actions found.'));
			expect(field().hasAttribute('aria-activedescendant')).toBe(false);
			await press(fixture, '{ArrowDown}');
			expect(field().hasAttribute('aria-activedescendant')).toBe(false);
		});

		it('prefers the label over the rendered text [menu-289]', async () => {
			await render(ItemKindsHost);
			await query('app');
			expect(visible('labelled')).toBe(true);
			await query('fruit');
			expect(visible('labelled')).toBe(false);
		});
	});

	describe('kinds', () => {
		it('filters each kind of item without changing its role [menu-266]', async () => {
			await render(ItemKindsHost);
			await query('show');
			expect(visible('checkbox')).toBe(true);
			expect(get('checkbox').getAttribute('role')).toBe('menuitemcheckbox');
			expect(visible('labelled')).toBe(false);
			await query('cherry');
			expect(visible('radio')).toBe(true);
			expect(get('radio').getAttribute('role')).toBe('menuitemradio');
			expect(visible('checkbox')).toBe(false);
			await query('date');
			expect(visible('link')).toBe(true);
			expect(get('link').getAttribute('role')).toBe('menuitem');
			expect(visible('radio')).toBe(false);
		});

		it('keeps the state of an uncontrolled checkbox while it is filtered out [menu-267]', async () => {
			await render(ItemKindsHost);
			await userEvent.click(get('checkbox'));
			await settle(fixture);
			expect(get('checkbox').getAttribute('aria-checked')).toBe('false');
			await query('cherry');
			expect(visible('checkbox')).toBe(false);
			await query('show');
			expect(get('checkbox').getAttribute('aria-checked')).toBe('false');
		});

		it('keeps a disabled item reachable with the arrow keys but does not activate it [menu-357, menu-358]', async () => {
			const host = await render(ItemKindsHost);
			await press(fixture, '{ArrowDown}{ArrowDown}');
			expect(field().getAttribute('aria-activedescendant')).toBe(get('disabled').id);
			await press(fixture, '{Enter}');
			expect(host.clicked).not.toHaveBeenCalled();
			expect(find('list')).not.toBeNull();
		});

		it('preserves modifiers when the input activates a link item [menu-282]', async () => {
			const host = await render(ItemKindsHost);
			await query('date');
			await press(fixture, '{ArrowDown}{Control>}{Enter}{/Control}');
			expect(host.clicked).toHaveBeenCalledOnce();
			expect(host.clicked.mock.calls[0]?.[0].ctrlKey).toBe(true);
		});

		it('preserves input focus on item presses [menu-275]', async () => {
			await render(ItemKindsHost);
			const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
			get('labelled').dispatchEvent(down);
			expect(down.defaultPrevented).toBe(true);
			await userEvent.click(get('checkbox'));
			expect(focused()).toBe('input');
		});

		it('keeps the focus on the input when an item of any kind is pressed [menu-349]', async () => {
			const host = await render(ItemKindsHost);
			host.closes.set(false);
			await settle(fixture);
			for (const [id, calls] of [
				['disabled', 0],
				['labelled', 1],
				['link', 2],
				['checkbox', 2],
				['radio', 2],
			] as const) {
				await userEvent.click(get(id), { force: true });
				expect(focused(), id).toBe('input');
				expect(host.clicked, id).toHaveBeenCalledTimes(calls);
			}
			expect(get('checkbox').getAttribute('aria-checked')).toBe('false');
			expect(get('radio').getAttribute('aria-checked')).toBe('true');
		});
	});

	it('hides a group, label included, once the query filters out all of its items [menu-225, menu-146]', async () => {
		await render(ItemKindsHost);
		await query('date');
		expect(visible('fruit-group')).toBe(false);
		expect(visible('radio-group')).toBe(false);
		await query('cherry');
		expect(visible('radio-group')).toBe(true);
		expect(visible('fruit-group')).toBe(false);
	});

	it('keeps a group with no registered items visible while filtering [menu-280]', async () => {
		await render(ItemKindsHost);
		await query('date');
		expect(visible('empty-group')).toBe(true);
	});

	it('renders Empty when no items are registered at all [menu-279]', async () => {
		await render(NoItemsHost);
		expect(get('empty').textContent).toBe('No actions found');
	});

	it('removes Empty once the query matches again [menu-290]', async () => {
		fixture = await renderFilterMenu();
		expect(get('empty').textContent).toBe('');
		await query('zzz');
		expect(get('empty').textContent).toBe('No actions found.');
		await query('ren');
		expect(get('empty').textContent).toBe('');
		expect(shownItems()).toEqual(['Rename']);
	});

	it('leaves modified editing keys to the input while an item is highlighted [menu-283]', async () => {
		fixture = await renderFilterMenu();
		await press(fixture, '{ArrowDown}');
		const free = (key: string, held: KeyboardEventInit) =>
			field().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...held }));
		expect(free('ArrowDown', { shiftKey: true })).toBe(true);
		expect(free('ArrowLeft', { shiftKey: true })).toBe(true);
		expect(free('ArrowRight', { altKey: true })).toBe(true);
		expect(free('Home', { metaKey: true })).toBe(true);
		expect(free('End', { shiftKey: true })).toBe(true);
		await settle(fixture);
		expect(activeItem()).toBe('Rename');
	});

	it('does not seed a highlight when the trigger regains focus while open [menu-286]', async () => {
		fixture = await renderFilterMenu((host) => host.defaultOpen.set(false));
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(focused()).toBe('input'));
		get('trigger').focus();
		await settle(fixture);
		expect(activeItem()).toBeNull();
	});

	describe('names', () => {
		it('uses the id passed to the input [menu-288]', async () => {
			await render(ItemKindsHost);
			expect(field().id).toBe('action-filter');
			expect(field().labels?.[0]?.textContent).toBe('Filter actions');
		});

		it('labels the list with the trigger when no label is given [menu-313]', async () => {
			fixture = await renderFilterMenu();
			expect(get('list').getAttribute('aria-labelledby')).toBe(get('trigger').id);
			expect(get('popup').getAttribute('aria-labelledby')).toBe(get('trigger').id);
		});

		it('does not point the popup or list at a trigger that never rendered [menu-312]', async () => {
			await render(NoItemsHost);
			expect(get('popup').hasAttribute('aria-labelledby')).toBe(false);
			expect(get('list').hasAttribute('aria-labelledby')).toBe(false);
		});

		it('omits aria-controls when the list has an explicitly empty id [menu-314]', async () => {
			const host = await render(ItemKindsHost);
			expect(field().getAttribute('aria-controls')).toBe(get('list').id);
			host.listId.set('');
			await settle(fixture);
			expect(field().hasAttribute('aria-controls')).toBe(false);
		});
	});
});
