import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	type BrnMenuAutoHighlight,
	type BrnMenuFilterFn,
	type BrnMenuHighlightDetails,
	BrnMenuImports,
} from '../index';
import { focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			brnMenuFilterProvider
			[open]="open()"
			[defaultOpen]="defaultOpen()"
			[keepMounted]="keepMounted()"
			[disabled]="disabled()"
			[orientation]="orientation()"
			(itemHighlighted)="highlighted($event)"
			[modal]="false"
			[filter]="filter()"
			[locale]="locale()"
			[autoHighlight]="autoHighlight()"
			[value]="value()"
			[defaultValue]="defaultValue()"
			(valueChangeDetails)="changed($event.value, $event.reason)"
		>
			<button brnMenuTrigger [openOnHover]="openOnHover()" [delay]="0" data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" (focus)="inputFocused()" />
				<button brnMenuClear [disabled]="clearDisabled()" aria-label="Clear filter" data-testid="clear">x</button>
				<div brnMenuEmpty data-testid="empty">No actions found.</div>
				<div brnMenuList data-testid="list">
					@for (item of items(); track track(item, $index)) {
						<div
							brnMenuItem
							[label]="labels()[item]"
							[attr.id]="ids()[item]"
							[disabled]="disabledItems().includes(item)"
							[attr.data-testid]="'item-' + $index"
							(click)="chosen(item)"
						>
							{{ item }}
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
export class FilterMenuHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly defaultOpen = signal(true);
	public readonly disabled = signal(false);
	public readonly clearDisabled = signal(false);
	public readonly items = signal<readonly string[]>(['Rename', 'Duplicate', 'Delete']);
	public readonly orientation = signal<'vertical' | 'horizontal'>('vertical');
	public readonly openOnHover = signal(false);
	public readonly disabledItems = signal<readonly string[]>([]);
	public readonly labels = signal<Readonly<Record<string, string>>>({});
	public readonly ids = signal<Readonly<Record<string, string>>>({});
	public readonly keepMounted = signal(false);
	public readonly inputFocused = vi.fn<() => void>();
	public readonly keyed = signal(false);
	public readonly highlighted = vi.fn<(details: BrnMenuHighlightDetails) => void>();
	public readonly filter = signal<BrnMenuFilterFn | null | undefined>(undefined);
	public readonly locale = signal<string | undefined>(undefined);
	public readonly autoHighlight = signal<BrnMenuAutoHighlight>(false);
	public readonly value = signal<string | undefined>(undefined);
	public readonly defaultValue = signal('');
	public readonly changed = vi.fn<(value: string, reason: string) => void>();
	public readonly chosen = vi.fn<(item: string) => void>();

	public track(item: string, index: number): string | number {
		return this.keyed() ? item : index;
	}
}

/** Renders the menu, open with the focus on its input unless the host starts it closed. */
export async function renderFilterMenu(
	setUp: (host: FilterMenuHost) => void = () => undefined,
): Promise<ComponentFixture<FilterMenuHost>> {
	const fixture = TestBed.createComponent(FilterMenuHost);
	setUp(fixture.componentInstance);
	await settle(fixture);
	if (fixture.componentInstance.defaultOpen() && !fixture.componentInstance.disabled()) {
		await until(fixture, () => expect(focused()).toBe('input'));
	}
	return fixture;
}

export async function press(fixture: ComponentFixture<unknown>, keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await settle(fixture);
}

export function field(): HTMLInputElement {
	const input = get('input');
	if (!(input instanceof HTMLInputElement)) throw new Error('the filter input is no input');
	return input;
}

const items = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];

export const shownItems = () => items().flatMap((item) => (item.hidden ? [] : [item.textContent.trim()]));

/** The text of the item the input points at, which must be the only one marked as highlighted. */
export function activeItem(): string | null {
	const marked = items().filter((item) => item.hasAttribute('data-highlighted'));
	const id = field().getAttribute('aria-activedescendant');
	expect(marked.map((item) => item.id)).toEqual(id === null ? [] : [id]);
	return marked[0]?.textContent.trim() ?? null;
}
