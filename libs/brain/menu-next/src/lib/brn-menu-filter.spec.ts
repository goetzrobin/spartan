import { ChangeDetectionStrategy, Component, ErrorHandler, type Type, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnMenuAutoHighlight, type BrnMenuFilterChangeDetails, BrnMenuImports } from '../index';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			brnMenuFilterProvider
			[autoHighlight]="autoHighlight()"
			[value]="value()"
			(valueChangeDetails)="changed($event)"
			(itemHighlighted)="highlights.push($event.item?.textContent?.trim() + ':' + $event.reason)"
		>
			<button brnMenuTrigger data-testid="trigger">Fruit</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Search" data-testid="input" />
				<button brnMenuClear data-testid="clear">Clear</button>
				<div brnMenuEmpty data-testid="empty">No fruit</div>
				<div brnMenuList data-testid="list">
					<div brnMenuGroup data-testid="group">
						<div brnMenuItem data-testid="apple" (click)="clicked('Apple')">Apple</div>
						<div brnMenuItem data-testid="apricot" (click)="clicked('Apricot')">Apricot</div>
					</div>
					<div brnMenuItem data-testid="banana" (click)="clicked('Banana')">Banana</div>
				</div>
			</div>
		</div>
	`,
})
class FilterHost {
	public readonly autoHighlight = signal<BrnMenuAutoHighlight>(false);
	public readonly value = signal<string | undefined>(undefined);
	public readonly clicked = vi.fn<(name: string) => void>();
	public readonly changes: string[] = [];
	public readonly highlights: string[] = [];
	public readonly accepts = signal(true);

	public changed(details: BrnMenuFilterChangeDetails): void {
		this.changes.push(`${details.reason}:${details.value}`);
		if (!this.accepts()) details.cancel();
	}
}

const shown = () => ['apple', 'apricot', 'banana'].filter((id) => !get(id).hidden);
const active = () => {
	const id = get('input').getAttribute('aria-activedescendant');
	return id === null ? null : (document.getElementById(id)?.getAttribute('data-testid') ?? `missing ${id}`);
};

describe('BrnMenuFilterProvider', () => {
	let fixture: ComponentFixture<FilterHost>;
	let host: FilterHost;

	async function render(type: Type<FilterHost> = FilterHost): Promise<void> {
		fixture = TestBed.createComponent(type);
		host = fixture.componentInstance;
		await settle(fixture);
	}

	async function open(by: 'click' | 'key' = 'click'): Promise<void> {
		if (by === 'click') await userEvent.click(get('trigger'));
		else {
			get('trigger').focus();
			await userEvent.keyboard('{Enter}');
		}
		await until(fixture, () => expect(focused()).toBe('input'));
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('gives the popup, the list and the input their roles', async () => {
		await render();
		expect(get('trigger').getAttribute('aria-haspopup')).toBe('dialog');
		await open();

		expect(get('popup').getAttribute('role')).toBe('dialog');
		expect(get('list').getAttribute('role')).toBe('menu');
		expect(get('input').getAttribute('role')).toBe('searchbox');
		expect(get('input').getAttribute('aria-controls')).toBe(get('list').id);
	});

	it('filters items by text and shows the empty state [menu-160]', async () => {
		await render();
		await open();
		expect(shown()).toEqual(['apple', 'apricot', 'banana']);
		expect(get('empty').textContent).toBe('');

		await userEvent.keyboard('ap');
		await until(fixture, () => expect(shown()).toEqual(['apple', 'apricot']));

		await userEvent.keyboard('zz');
		await until(fixture, () => expect(shown()).toEqual([]));
		expect(get('empty').textContent).toBe('No fruit');
		expect(get('group').hidden).toBe(true);
	});

	it('navigates the list from the input with aria-activedescendant [menu-161]', async () => {
		await render();
		await open();
		expect(active()).toBeNull();

		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(active()).toBe('apple'));
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		await until(fixture, () => expect(active()).toBe('banana'));
		expect(focused()).toBe('input');
		expect(get('banana').hasAttribute('data-highlighted')).toBe(true);
		expect(host.highlights).toEqual(['Apple:keyboard', 'Apricot:keyboard', 'Banana:keyboard']);

		await userEvent.keyboard('{Enter}');
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(host.clicked).toHaveBeenCalledExactlyOnceWith('Banana');
	});

	it('highlights the first item when a key opens the menu, with the focus on the input', async () => {
		await render();
		await open('key');
		await until(fixture, () => expect(active()).toBe('apple'));
		expect(focused()).toBe('input');
	});

	it('supports a controlled query [menu-162]', async () => {
		await render();
		host.value.set('ban');
		await open();
		await until(fixture, () => expect(shown()).toEqual(['banana']));

		await userEvent.keyboard('x');
		await settle(fixture);
		expect(host.changes).toEqual(['input-change:banx']);
		expect((get('input') as HTMLInputElement).value).toBe('ban');
		expect(shown()).toEqual(['banana']);
	});

	it('highlights the first match while typing with autoHighlight', async () => {
		await render();
		host.autoHighlight.set(true);
		await open();
		expect(active()).toBeNull();
		await userEvent.keyboard('b');
		await until(fixture, () => expect(active()).toBe('banana'));
		await userEvent.keyboard('{Backspace}');
		await until(fixture, () => expect(active()).toBeNull());
	});

	it('clears the query with the clear button and keeps the focus on the input', async () => {
		await render();
		await open();
		expect(get('clear').hidden).toBe(true);
		await userEvent.keyboard('ban');
		await until(fixture, () => expect(get('clear').hidden).toBe(false));

		await userEvent.click(get('clear'));

		await until(fixture, () => expect(shown()).toEqual(['apple', 'apricot', 'banana']));
		expect(focused()).toBe('input');
		expect(host.changes.at(-1)).toBe('clear-press:');
	});

	it('resets the query once when the popup closes', async () => {
		await render();
		await open();
		await userEvent.keyboard('ban');
		await until(fixture, () => expect(shown()).toEqual(['banana']));
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(find('popup')).toBeNull());
		await settle(fixture);
		expect(host.changes.filter((change) => change.startsWith('popup-close'))).toEqual(['popup-close:']);

		await open();
		expect((get('input') as HTMLInputElement).value).toBe('');
		expect(shown()).toEqual(['apple', 'apricot', 'banana']);
	});

	it('leaves the query and the items as they are when a change is canceled', async () => {
		await render();
		host.accepts.set(false);
		await open();
		await userEvent.keyboard('b');
		await settle(fixture);
		expect((get('input') as HTMLInputElement).value).toBe('');
		expect(shown()).toEqual(['apple', 'apricot', 'banana']);
	});
});

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="plain-trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal><input brnMenuInput /></div>
		</div>
	`,
})
class PlainMenuHost {}

it('throws when a filter part is rendered in a plain menu [menu-164]', async () => {
	const handleError = vi.fn<(error: unknown) => void>();
	TestBed.configureTestingModule({
		providers: [{ provide: ErrorHandler, useValue: { handleError } }],
		rethrowApplicationErrors: false,
	});
	const fixture = TestBed.createComponent(PlainMenuHost);
	await settle(fixture);
	get('plain-trigger').click();
	await settle(fixture);

	expect(handleError).toHaveBeenCalledWith(
		expect.objectContaining({
			message: expect.stringContaining(
				'BrnMenu: brnMenuInput must be placed in the popup of a menu with brnMenuFilterProvider.',
			),
		}),
	);
	fixture.destroy();
});
