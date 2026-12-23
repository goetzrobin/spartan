import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnMenuCheckboxItemChangeDetails, type BrnMenuFilterChangeDetails, BrnMenuImports } from '../index';
import {
	activeItem,
	field,
	type FilterMenuHost,
	press,
	renderFilterMenu,
	shownItems,
} from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	selector: 'brn-test-no-results',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: 'No results for {{ rendered() }}',
})
class NoResults {
	public static readonly created = vi.fn<() => void>();
	public readonly rendered = signal('this query');

	constructor() {
		NoResults.created();
	}
}

@Component({
	imports: [BrnMenuImports, NoResults],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			brnMenuFilterProvider
			[modal]="false"
			[defaultValue]="defaultValue()"
			(valueChangeDetails)="proposed($event)"
			(openChangeDetails)="opened($event)"
			(openChangeComplete)="completed($event)"
		>
			<button brnMenuTrigger data-testid="trigger" (click)="triggerClicked()">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup" (keydown)="popupKeyed($event.key)">
				<input brnMenuInput aria-label="Filter" data-testid="input" (keydown)="inputKeyed($event)" />
				<button brnMenuClear aria-label="Clear" data-testid="clear">x</button>
				<div brnMenuEmpty data-testid="empty">
					@if (query() === null) {
						<brn-test-no-results data-testid="no-results" />
					} @else {
						No matches for {{ query() }}
					}
				</div>
				<div brnMenuList data-testid="list">
					<div brnMenuItem data-testid="rename" (click)="chosen()">Rename</div>
					<div brnMenuItem data-testid="copy">Copy</div>
					<div
						brnMenuCheckboxItem
						data-testid="checkbox"
						[closeOnClick]="false"
						[checked]="checked()"
						(checkedChangeDetails)="checking($event)"
						(checkedChange)="checked.set($event)"
					>
						Hidden files
					</div>
				</div>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class CancelHost {
	public readonly defaultValue = signal('');
	public readonly checked = signal(false);
	public readonly query = signal<string | null>(null);
	public readonly proposed = vi.fn<(details: BrnMenuFilterChangeDetails) => void>();
	public readonly opened = vi.fn<(details: BrnPopoverChangeDetails) => void>();
	public readonly completed = vi.fn<(open: boolean) => void>();
	public readonly checking = vi.fn<(details: BrnMenuCheckboxItemChangeDetails) => void>();
	public readonly triggerClicked = vi.fn<() => void>();
	public readonly popupKeyed = vi.fn<(key: string) => void>();
	public readonly inputKeyed = vi.fn<(event: KeyboardEvent) => void>();
	public readonly chosen = vi.fn<() => void>();
}

describe('changes of a filterable menu', () => {
	describe('the query', () => {
		it('stays as it is until the app that controls it changes it', async () => {
			const fixture = await renderFilterMenu((host) => {
				host.value.set('dup');
			});
			expect(field().value).toBe('dup');
			expect(shownItems()).toEqual(['Duplicate']);
			await press(fixture, 'x');
			expect(fixture.componentInstance.changed).toHaveBeenCalledWith('dupx', 'input-change');
			expect(field().value).toBe('dup');
		});

		it('highlights the first match of a query the app controls and accepts [menu-213]', async () => {
			const fixture = await renderFilterMenu((host) => {
				host.items.set(['Rename', 'Delete']);
				host.autoHighlight.set(true);
				host.value.set('');
				host.changed.mockImplementation((value) => {
					host.value.set(value);
				});
			});
			await press(fixture, 'del');
			expect(field().value).toBe('del');
			expect(shownItems()).toEqual(['Delete']);
			expect(activeItem()).toBe('Delete');
		});

		it('clears the highlight when a controlled query replaces the visible item [menu-237]', async () => {
			const fixture = await renderFilterMenu((host) => {
				host.items.set(['Apple', 'Banana']);
				host.value.set('ban');
			});
			await press(fixture, '{ArrowDown}');
			expect(activeItem()).toBe('Banana');
			fixture.componentInstance.value.set('app');
			await settle(fixture);
			expect(shownItems()).toEqual(['Apple']);
			expect(activeItem()).toBeNull();
			await press(fixture, '{Enter}');
			expect(fixture.componentInstance.chosen).not.toHaveBeenCalled();
		});

		it('releases the highlight when it is cleared [menu-277]', async () => {
			const fixture = await renderFilterMenu((host) => {
				host.items.set(['Apple', 'Banana']);
			});
			await press(fixture, 'ban{ArrowDown}');
			expect(activeItem()).toBe('Banana');
			await userEvent.click(get('clear'));
			await until(fixture, () => expect(shownItems()).toEqual(['Apple', 'Banana']));
			expect(activeItem()).toBeNull();
			await press(fixture, '{Enter}');
			expect(fixture.componentInstance.chosen).not.toHaveBeenCalled();
		});

		it('gives a custom filter the text of each item and the query [menu-296]', async () => {
			const filter = vi.fn((text: string, query: string) => text.toLowerCase().startsWith(query));
			const fixture = await renderFilterMenu((host) => {
				host.filter.set(filter);
			});
			await press(fixture, 'de');
			expect(shownItems()).toEqual(['Delete']);
			expect(filter).toHaveBeenCalledWith('Delete', 'de');
			expect(filter).toHaveBeenCalledWith('Rename', 'de');
			expect(filter.mock.calls.every((call) => call.length === 2)).toBe(true);
		});

		it('is reset with the highlight across a close and a reopen [menu-331]', async () => {
			const fixture = await renderFilterMenu((host) => host.keepMounted.set(true));
			const input = field();
			await press(fixture, 'ren{ArrowDown}');
			expect(activeItem()).toBe('Rename');
			await press(fixture, '{Escape}');
			await until(fixture, () => expect(input.value).toBe(''));
			expect(field()).toBe(input);
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(focused()).toBe('input'));
			expect(field().value).toBe('');
			expect(shownItems()).toEqual(['Rename', 'Duplicate', 'Delete']);
			expect(activeItem()).toBeNull();
		});
	});

	describe('the items, matched by the app', () => {
		async function renderResults(setUp: (host: FilterMenuHost) => void, items: string[]) {
			return renderFilterMenu((host) => {
				host.keyed.set(true);
				host.items.set(items);
				setUp(host);
			});
		}

		it('clear a stale highlight when they change [menu-768]', async () => {
			const fixture = await renderResults((host) => host.filter.set(null), ['A', 'B', 'C']);
			await press(fixture, 'q{ArrowDown}{ArrowDown}{ArrowDown}');
			expect(activeItem()).toBe('C');
			fixture.componentInstance.items.set(['X', 'Y', 'Z']);
			await until(fixture, () => expect(activeItem()).toBeNull());
			expect(shownItems()).toEqual(['X', 'Y', 'Z']);
		});

		it('keep the first one highlighted with autoHighlight [menu-769]', async () => {
			const fixture = await renderResults(
				(host) => {
					host.filter.set(null);
					host.autoHighlight.set(true);
				},
				['A', 'B'],
			);
			await press(fixture, 'q');
			await until(fixture, () => expect(activeItem()).toBe('A'));
			fixture.componentInstance.items.set([]);
			await until(fixture, () => expect(activeItem()).toBeNull());
			fixture.componentInstance.items.set(['X', 'Y']);
			await until(fixture, () => expect(activeItem()).toBe('X'));
		});

		it('clear a stale highlight when they change with an empty query [menu-770]', async () => {
			const fixture = await renderResults(() => undefined, ['A', 'B']);
			await press(fixture, '{ArrowDown}{ArrowDown}');
			expect(activeItem()).toBe('B');
			fixture.componentInstance.items.set(['B', 'A']);
			await until(fixture, () => expect(activeItem()).toBeNull());
		});
	});

	it('shows the ring of the input again after a keyboard session and a pointer open [menu-198]', async () => {
		const fixture = await renderFilterMenu((host) => {
			host.defaultOpen.set(false);
			host.autoHighlight.set('always');
		});
		for (const session of ['first', 'second']) {
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(focused()).toBe('input'));
			await until(fixture, () => expect(activeItem(), session).toBe('Rename'));
			expect(field().hasAttribute('data-highlighted'), session).toBe(true);
			await press(fixture, '{ArrowDown}');
			expect(field().hasAttribute('data-highlighted'), session).toBe(false);
			await press(fixture, '{Escape}');
			await until(fixture, () => expect(find('popup')).toBeNull());
		}
	});

	it('shows the ring again when the app reopens the menu, and not while it closes [menu-771]', async () => {
		const fixture = await renderFilterMenu((host) => {
			host.open.set(true);
			host.keepMounted.set(true);
			host.autoHighlight.set('always');
		});
		await userEvent.click(field());
		await settle(fixture);
		expect(field().hasAttribute('data-highlighted')).toBe(true);
		await press(fixture, '{ArrowDown}');
		expect(field().hasAttribute('data-highlighted')).toBe(false);

		fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(field().hasAttribute('data-highlighted')).toBe(false);

		fixture.componentInstance.open.set(true);
		await until(fixture, () => expect(focused()).toBe('input'));
		expect(activeItem()).toBe('Rename');
		expect(field().hasAttribute('data-highlighted')).toBe(true);
	});

	describe('the clear button', () => {
		it('is out of the tab order and the accessibility tree [menu-148]', async () => {
			await renderFilterMenu((host) => host.defaultValue.set('re'));
			expect(get('clear').getAttribute('tabindex')).toBe('-1');
			expect(get('clear').getAttribute('aria-hidden')).toBe('true');
		});

		it('is not shown while the query is empty [menu-773]', async () => {
			await renderFilterMenu();
			expect(get('clear').checkVisibility()).toBe(false);
		});

		it('clears the query, focuses the input and goes away [menu-774]', async () => {
			const fixture = await renderFilterMenu((host) => host.defaultValue.set('re'));
			await userEvent.click(get('clear'));
			await until(fixture, () => expect(field().value).toBe(''));
			expect(focused()).toBe('input');
			expect(get('clear').checkVisibility()).toBe(false);
			expect(fixture.componentInstance.changed).toHaveBeenLastCalledWith('', 'clear-press');
		});

		it('focuses the input before the app hears about it, where Base UI does it after', async () => {
			const heard: (string | null)[] = [];
			const fixture = await renderFilterMenu((host) => {
				host.defaultValue.set('re');
				host.changed.mockImplementation(() => {
					heard.push(focused());
				});
			});
			get('clear').focus();
			get('clear').click();
			await settle(fixture);
			expect(heard).toEqual(['input']);
		});

		it.each(['the button', 'the menu'])('does nothing while %s is disabled [menu-775]', async (disabled) => {
			const fixture = await renderFilterMenu((host) => {
				host.defaultValue.set('re');
				host.open.set(true);
				if (disabled === 'the button') host.clearDisabled.set(true);
				else host.disabled.set(true);
			});
			await until(fixture, () => expect(find('clear')).not.toBeNull());
			expect(get('clear').matches(':disabled')).toBe(true);
			expect(field().disabled).toBe(disabled === 'the menu');
			get('clear').click();
			await settle(fixture);
			expect(field().value).toBe('re');
			expect(fixture.componentInstance.changed).not.toHaveBeenCalled();
		});
	});

	describe('in an app that listens', () => {
		let fixture: ComponentFixture<CancelHost>;
		let host: CancelHost;

		async function render(setUp: (host: CancelHost) => void = () => undefined): Promise<void> {
			NoResults.created.mockClear();
			fixture = TestBed.createComponent(CancelHost);
			host = fixture.componentInstance;
			setUp(host);
			await settle(fixture);
		}

		async function open(): Promise<void> {
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(focused()).toBe('input'));
		}

		it('leaves the query, the items and the highlight alone when a change is canceled [menu-236]', async () => {
			await render((created) => {
				created.defaultValue.set('ren');
				created.proposed.mockImplementation((details) => {
					details.cancel();
				});
			});
			await open();
			await press(fixture, '{ArrowDown}');
			const unchanged = () => {
				expect(field().value).toBe('ren');
				expect(shownItems()).toEqual(['Rename']);
				expect(activeItem()).toBe('Rename');
			};
			unchanged();
			await press(fixture, 'x');
			expect(host.proposed).toHaveBeenCalledOnce();
			unchanged();
			await userEvent.click(get('clear'));
			await settle(fixture);
			expect(host.proposed).toHaveBeenCalledTimes(2);
			unchanged();
		});

		it('keeps the nodes of the items that match a default query [menu-195]', async () => {
			await render((created) => created.defaultValue.set('ren'));
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(find('rename')).not.toBeNull());
			const rename = get('rename');
			await until(fixture, () => expect(shownItems()).toEqual(['Rename']));
			await settle(fixture);
			expect(get('rename')).toBe(rename);
			expect(rename.isConnected).toBe(true);
		});

		it('stays closed when the open is canceled [menu-303]', async () => {
			await render((created) =>
				created.opened.mockImplementation((details) => {
					details.cancel();
				}),
			);
			await userEvent.click(get('trigger'));
			await settle(fixture);
			expect(host.opened).toHaveBeenCalledOnce();
			expect(find('popup')).toBeNull();
		});

		it('leaves a checkbox item unchecked when its change is canceled [menu-304]', async () => {
			await render((created) =>
				created.checking.mockImplementation((details) => {
					details.cancel();
				}),
			);
			await open();
			await userEvent.click(get('checkbox'));
			await settle(fixture);
			expect(host.checking).toHaveBeenCalledOnce();
			expect(get('checkbox').getAttribute('aria-checked')).toBe('false');
		});

		it('tracks a controlled checkbox item [menu-305]', async () => {
			await render();
			await open();
			expect(get('checkbox').getAttribute('aria-checked')).toBe('false');
			await userEvent.click(get('checkbox'));
			await until(fixture, () => expect(get('checkbox').getAttribute('aria-checked')).toBe('true'));
			expect(find('popup')).not.toBeNull();
			host.checked.set(false);
			await settle(fixture);
			expect(get('checkbox').getAttribute('aria-checked')).toBe('false');
		});

		it('creates the content of Empty with the menu, and puts it in the page only while nothing matches [menu-306]', async () => {
			await render();
			await open();
			expect(get('empty').textContent).toBe('');
			expect(NoResults.created).toHaveBeenCalledOnce();
			expect(find('no-results')).toBeNull();
			await press(fixture, 'zz');
			expect(get('empty').textContent.trim()).toBe('No results for this query');
		});

		it('keeps Empty in step with a message that changes [menu-767]', async () => {
			await render((created) => {
				created.query.set('');
				created.proposed.mockImplementation((details) => {
					created.query.set(details.value);
				});
			});
			await open();
			await press(fixture, 'zz');
			expect(get('empty').textContent.trim()).toBe('No matches for zz');
			await press(fixture, 'q');
			expect(get('empty').textContent.trim()).toBe('No matches for zzq');
			expect(get('empty').getAttribute('role')).toBe('status');
		});

		it('runs a handler of the app once per interaction on each part [menu-319]', async () => {
			await render();
			await open();
			expect(host.triggerClicked).toHaveBeenCalledOnce();
			await press(fixture, 'r');
			expect(host.inputKeyed).toHaveBeenCalledOnce();
			expect(host.popupKeyed).not.toHaveBeenCalled();
			await press(fixture, '{Escape}');
			expect(host.popupKeyed).toHaveBeenCalledExactlyOnceWith('Escape');
		});

		it('keeps the focus on the input when a close by Shift+Tab is canceled [menu-330]', async () => {
			await render((created) =>
				created.opened.mockImplementation((details) => {
					if (!details.open) details.cancel();
				}),
			);
			await open();
			await press(fixture, '{Shift>}{Tab}{/Shift}');
			expect(host.opened).toHaveBeenCalledTimes(2);
			expect(focused()).toBe('input');
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
			await press(fixture, 'r');
			expect(field().value).toBe('r');
		});

		it('reports the end of its opening and of its closing [menu-285]', async () => {
			await render();
			await open();
			await until(fixture, () => expect(host.completed).toHaveBeenCalledExactlyOnceWith(true));
			await press(fixture, '{Escape}');
			await until(fixture, () => expect(host.completed).toHaveBeenLastCalledWith(false));
		});

		it('does not set aria-selected on a highlighted item outside WebKit [menu-292]', async () => {
			await render();
			await open();
			await press(fixture, '{ArrowDown}');
			expect(get('rename').hasAttribute('data-highlighted')).toBe(true);
			expect(get('rename').hasAttribute('aria-selected')).toBe(false);
		});
	});
});
