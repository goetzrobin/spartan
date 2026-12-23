import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, settle, until } from './brn-combobox-testing.test';

export const ITEMS = Array.from({ length: 12 }, (_, index) => `Item ${index}`);
export const ITEM_HEIGHT = 30;

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnCombobox [defaultValue]="initial()" (valueChange)="changes.push($event)">
			<input brnComboboxInput data-testid="trigger" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div
					brnComboboxList
					data-testid="scroller"
					style="height: 100px; max-height: none; overflow-y: auto; padding: 0"
				>
					@for (item of items(); track item) {
						<div
							brnComboboxItem
							[value]="item"
							[disabled]="disabledItems().includes(item)"
							style="height: 30px; box-sizing: border-box; margin: 0"
							(click)="activated.push(item)"
						>
							<span>{{ item }}</span>
						</div>
					}
				</div>
			</div>
		</div>
		<button data-testid="after" style="position: fixed; top: 400px; left: 300px" (click)="outsideClicks.push('after')">
			After
		</button>
	`,
})
export class ListHost {
	public readonly initial = signal<string | null>(null);
	public readonly items = signal<readonly string[]>(ITEMS);
	public readonly disabledItems = signal<readonly string[]>([]);
	public readonly changes: unknown[] = [];
	public readonly activated: string[] = [];
	public readonly outsideClicks: string[] = [];
}

export type ListFixture = ComponentFixture<ListHost>;

export function options(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])'));
}

export function shown(element: HTMLElement | null): boolean {
	return element?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) === true;
}

export function item(index: number): HTMLElement {
	const found = options().filter((option) => option.textContent.trim() === ITEMS[index]);
	const [only] = found;
	if (only === undefined || found.length > 1) throw new Error(`${found.length} options are named "Item ${index}"`);
	return only;
}

export function highlightedIndex(): number {
	const highlighted = options().filter((option) => option.hasAttribute('data-highlighted'));
	const [first] = highlighted;
	if (highlighted.length > 1) throw new Error(`${highlighted.length} items are highlighted`);
	return first === undefined ? -1 : ITEMS.indexOf(first.textContent.trim());
}

export function focusOwner(): 'trigger' | 'item' | 'popup' | 'outside' {
	const active = document.activeElement;
	if (active === get('trigger')) return 'trigger';
	if (options().some((option) => option.contains(active))) return 'item';
	return find('popup')?.contains(active) === true ? 'popup' : 'outside';
}

export function fullyVisible(element: HTMLElement): boolean {
	const box = element.getBoundingClientRect();
	const scroller = get('scroller').getBoundingClientRect();
	return box.top >= scroller.top - 1 && box.bottom <= scroller.bottom + 1;
}

export async function renderList(setup: (host: ListHost) => void = () => undefined): Promise<ListFixture> {
	const fixture = TestBed.createComponent(ListHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	await userEvent.hover(get('after'));
	return fixture;
}

export function expanded(): string | null {
	return get('trigger').getAttribute('aria-expanded');
}

export async function waitForOpen(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(expanded()).toBe('true');
		expect(shown(item(0))).toBe(true);
	});
	await settle(fixture);
}

export async function waitForClosed(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(expanded()).toBe('false');
	});
}

export async function openWithMouse(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(get('trigger'));
	await waitForOpen(fixture);
}

export async function pressOnTrigger(fixture: ComponentFixture<unknown>, key: string): Promise<void> {
	get('trigger').focus();
	await userEvent.keyboard(key);
	await waitForOpen(fixture);
}

export async function openWithKeyboard(fixture: ComponentFixture<unknown>): Promise<number> {
	await pressOnTrigger(fixture, '{ArrowDown}');
	await until(fixture, () => {
		expect(highlightedIndex()).not.toBe(-1);
	});
	return highlightedIndex();
}

export async function expectHighlight(fixture: ComponentFixture<unknown>, index: number): Promise<void> {
	await until(fixture, () => {
		expect(highlightedIndex()).toBe(index);
	});
}

export async function expectNoHighlight(fixture: ComponentFixture<unknown>): Promise<void> {
	await expectHighlight(fixture, -1);
	expect(get('trigger').hasAttribute('aria-activedescendant')).toBe(false);
}

export async function expectFocusOnItem(fixture: ComponentFixture<unknown>, index: number): Promise<void> {
	await until(fixture, () => {
		expect(item(index).id).not.toBe('');
		expect(get('trigger').getAttribute('aria-activedescendant')).toBe(item(index).id);
	});
	expect(document.activeElement).toBe(get('trigger'));
}

export async function hoverItem(fixture: ComponentFixture<unknown>, index: number): Promise<void> {
	await userEvent.hover(item(index));
	await expectHighlight(fixture, index);
}

export async function navigateTo(fixture: ComponentFixture<unknown>, from: number, to: number): Promise<void> {
	const key = to > from ? '{ArrowDown}' : '{ArrowUp}';
	for (let step = 0; step < Math.abs(to - from); step += 1) await userEvent.keyboard(key);
	await expectHighlight(fixture, to);
}

export function expectNothingCommitted({ componentInstance: { activated, changes } }: ListFixture): void {
	expect(activated).toEqual([]);
	expect(changes).toEqual([]);
}
