import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnMenuAutoHighlight, type BrnMenuFilterFn, BrnMenuImports } from '../index';
import { focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			brnMenuFilter
			[open]="open()"
			[defaultOpen]="defaultOpen()"
			[disabled]="disabled()"
			[modal]="false"
			[filter]="filter()"
			[locale]="locale()"
			[autoHighlight]="autoHighlight()"
			[value]="value()"
			[defaultValue]="defaultValue()"
			(valueChangeDetails)="changed($event.value, $event.reason)"
		>
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<button brnMenuClear aria-label="Clear filter" data-testid="clear">x</button>
				<div brnMenuEmpty data-testid="empty">No actions found.</div>
				<div brnMenuList data-testid="list">
					@for (item of items(); track $index) {
						<div brnMenuItem [attr.data-testid]="'item-' + $index" (click)="chosen(item)">{{ item }}</div>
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
	public readonly items = signal<readonly string[]>(['Rename', 'Duplicate', 'Delete']);
	public readonly filter = signal<BrnMenuFilterFn | null | undefined>(undefined);
	public readonly locale = signal<string | undefined>(undefined);
	public readonly autoHighlight = signal<BrnMenuAutoHighlight>(false);
	public readonly value = signal<string | undefined>(undefined);
	public readonly defaultValue = signal('');
	public readonly changed = vi.fn<(value: string, reason: string) => void>();
	public readonly chosen = vi.fn<(item: string) => void>();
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
