import { ChangeDetectionStrategy, Component, ErrorHandler, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports, createBrnMenuHandle } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [orientation]="orientation()" [loopFocus]="loopFocus()">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div>Header</div>
				@if (listed()) {
					<div brnMenuList [id]="listId()" data-testid="list">
						<div brnMenuItem data-testid="item-1">Rename</div>
						<div brnMenuItem data-testid="item-2">Duplicate</div>
						<div brnSubmenu>
							<div brnSubmenuTrigger data-testid="item-3">More</div>
							<div brnMenuPopup *brnMenuPortal data-testid="submenu">
								<div brnMenuList data-testid="sub-list"><div brnMenuItem data-testid="sub-item">Sub</div></div>
							</div>
						</div>
					</div>
				}
			</div>
		</div>
	`,
})
class PlainMenuHost {
	public readonly orientation = signal<'vertical' | 'horizontal'>('vertical');
	public readonly loopFocus = signal(true);
	public readonly listId = signal<string | undefined>(undefined);
	public readonly listed = signal(true);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnMenuTrigger [handle]="handle" data-testid="first">First</button>
		<button brnMenuTrigger [handle]="handle" data-testid="second">Second</button>
		<div brnMenu [handle]="handle">
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuList data-testid="list"><div brnMenuItem>Rename</div></div>
			</div>
		</div>
	`,
})
class TwoTriggersHost {
	public readonly handle = createBrnMenuHandle();
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnMenuTrigger [handle]="handle" payload="first" data-testid="first">First</button>
		<button brnMenuTrigger [handle]="handle" payload="second" data-testid="second">Second</button>
		<div brnMenu #menu="brnMenu" [handle]="handle" [modal]="false">
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuViewport>
					<ng-template brnMenuViewportContent>
						<div brnMenuList data-testid="list">
							<div brnMenuItem>{{ menu.payload() }}</div>
						</div>
					</ng-template>
				</div>
			</div>
		</div>
	`,
})
class ViewportListHost {
	public readonly handle = createBrnMenuHandle<string>();
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true">
			<div brnMenuPopup *brnMenuPortal>
				@if (swapped()) {
					<div brnMenuList data-testid="new-list"></div>
				} @else {
					<div brnMenuList data-testid="old-list"></div>
				}
				@for (extra of extras(); track extra) {
					<div brnMenuList></div>
				}
			</div>
		</div>
		<div brnMenu [open]="true" [modal]="false">
			<div brnMenuPopup *brnMenuPortal data-testid="keyed-popup">
				@for (key of [key()]; track key) {
					<div brnMenuList [attr.data-testid]="'keyed-' + key"></div>
				}
			</div>
		</div>
		<div brnMenu [open]="true" [modal]="false">
			<div brnMenuPopup *brnMenuPortal data-testid="blocks-popup">
				@if (key() === 'b') {
					<div brnMenuList data-testid="block-b"></div>
				}
				@if (key() === 'a') {
					<div brnMenuList data-testid="block-a"></div>
				}
			</div>
		</div>
	`,
})
class ListsHost {
	public readonly swapped = signal(false);
	public readonly extras = signal<readonly number[]>([]);
	public readonly key = signal('a');
}

describe('BrnMenuList in a plain menu', () => {
	let fixture: ComponentFixture<PlainMenuHost>;
	let host: PlainMenuHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(PlainMenuHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function press(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		await settle(fixture);
	}

	it('takes the menu role and label from the popup [menu-423]', async () => {
		await press();

		const list = get('list');
		expect(list.getAttribute('role')).toBe('menu');
		expect(list.getAttribute('aria-labelledby')).toBe(get('trigger').id);
		expect(get('popup').getAttribute('role')).toBe('presentation');
		expect(get('popup').hasAttribute('aria-labelledby')).toBe(false);
		expect(list.id).not.toBe('');
		expect(get('trigger').getAttribute('aria-controls')).toBe(list.id);
	});

	it('gives the role and label back to the popup when the list goes away', async () => {
		await press();
		host.listed.set(false);
		await settle(fixture);

		expect(get('popup').getAttribute('role')).toBe('menu');
		expect(get('popup').getAttribute('aria-labelledby')).toBe(get('trigger').id);
		expect(get('trigger').getAttribute('aria-controls')).toBe(get('popup').id);
	});

	it('updates the trigger when the open list changes its id [menu-424]', async () => {
		host.listId.set('old-list');
		await press();
		expect(get('trigger').getAttribute('aria-controls')).toBe('old-list');

		host.listId.set('new-list');
		await until(fixture, () => expect(get('trigger').getAttribute('aria-controls')).toBe('new-list'));
	});

	it('renders the orientation on the list [menu-425]', async () => {
		host.orientation.set('horizontal');
		await press();

		expect(get('list').getAttribute('aria-orientation')).toBe('horizontal');
		expect(get('popup').hasAttribute('aria-orientation')).toBe(false);
	});

	it('navigates the items with the keyboard [menu-426]', async () => {
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => expect(focused()).toBe('item-1'));

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(focused()).toBe('item-2'));
	});

	it('focuses the list rather than the presentational popup on a pointer open [menu-427]', async () => {
		await press();
		await until(fixture, () => expect(focused()).toBe('list'));

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(focused()).toBe('item-1'));
	});

	it('enters the list from the end with ArrowUp after a pointer open without looping [menu-429]', async () => {
		host.loopFocus.set(false);
		await press();
		await until(fixture, () => expect(focused()).toBe('list'));

		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => expect(focused()).toBe('item-3'));
	});

	it('names the list of a submenu on its trigger', async () => {
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => expect(focused()).toBe('item-1'));
		await userEvent.keyboard('{ArrowUp}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('sub-item'));

		expect(get('item-3').getAttribute('aria-controls')).toBe(get('sub-list').id);
		expect(get('sub-list').getAttribute('aria-labelledby')).toBe(get('item-3').id);
		expect(get('trigger').getAttribute('aria-controls')).toBe(get('list').id);
	});
});

it('does not point an inactive trigger at the list [menu-428]', async () => {
	const fixture = TestBed.createComponent(TwoTriggersHost);
	await settle(fixture);
	await userEvent.click(get('first'));
	await until(fixture, () => expect(find('list')).not.toBeNull());
	await settle(fixture);

	expect(get('first').getAttribute('aria-controls')).toBe(get('list').id);
	expect(get('second').hasAttribute('aria-controls')).toBe(false);
	fixture.destroy();
});

it.each([[[1]], [[1, 2]]])(
	'reports one error when a popup keeps the extra lists %j beside the first',
	async (extras) => {
		const handleError = vi.fn<(error: unknown) => void>();
		TestBed.configureTestingModule({ providers: [{ provide: ErrorHandler, useValue: { handleError } }] });
		const fixture = TestBed.createComponent(ListsHost);
		await settle(fixture);
		expect(handleError).not.toHaveBeenCalled();
		fixture.componentInstance.extras.set(extras);
		await settle(fixture);

		expect(handleError).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({
				message: expect.stringContaining('BrnMenu: a popup can hold only one brnMenuList.'),
			}),
		);
		fixture.destroy();
	},
);

it('takes a list that replaces the first', async () => {
	const fixture = TestBed.createComponent(ListsHost);
	await settle(fixture);
	fixture.componentInstance.swapped.set(true);
	await settle(fixture);

	expect(find('old-list')).toBeNull();
	expect(get('new-list').getAttribute('role')).toBe('menu');
	expect(document.querySelector('[brnMenuPopup]')?.getAttribute('role')).toBe('presentation');
	fixture.destroy();
});

it('keeps one list while a viewport changes its content for another trigger', async () => {
	const fixture = TestBed.createComponent(ViewportListHost);
	await settle(fixture);
	await userEvent.click(get('first'));
	await until(fixture, () => expect(get('list').textContent).toContain('first'));

	const first = get('list');
	const log = vi.spyOn(console, 'error');
	await userEvent.click(get('second'));

	await until(fixture, () => expect(get('second').getAttribute('aria-expanded')).toBe('true'));
	await until(fixture, () => {
		const controlled = document.getElementById(get('second').getAttribute('aria-controls') ?? '');
		expect(controlled?.textContent).toContain('second');
	});
	expect(first.isConnected).toBe(false);
	expect(log).not.toHaveBeenCalled();
	log.mockRestore();
	fixture.destroy();
});

it.each([
	{ order: 'a keyed @for', popup: 'keyed-popup', before: 'keyed-a', after: 'keyed-b' },
	{ order: 'an earlier @if block', popup: 'blocks-popup', before: 'block-a', after: 'block-b' },
])('takes a list that $order creates before the old one is removed', async ({ popup, before, after }) => {
	const fixture = TestBed.createComponent(ListsHost);
	await settle(fixture);
	expect(get(before).getAttribute('role')).toBe('menu');
	fixture.componentInstance.key.set('b');
	await settle(fixture);

	expect(find(before)).toBeNull();
	expect(get(after).getAttribute('role')).toBe('menu');
	expect(get(popup).getAttribute('role')).toBe('presentation');
	fixture.destroy();
});
