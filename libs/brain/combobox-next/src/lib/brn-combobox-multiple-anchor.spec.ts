import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { type MultiplePopupHost, brnMultiplePopup, brnOpenedFromTrigger } from './brn-combobox-multiple-testing.test';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [defaultValue]="initial()" (valueChange)="values.push($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@if (grouped()) {
						<div brnComboboxGroup>
							<div brnComboboxGroupLabel>Vegetables</div>
							<div brnComboboxItem value="artichoke" data-testid="artichoke">artichoke</div>
							<div brnComboboxItem value="spinach" data-testid="spinach">spinach</div>
						</div>
						<div brnComboboxGroup>
							<div brnComboboxGroupLabel>Fruits</div>
							<div brnComboboxItem value="apple" data-testid="apple">apple</div>
							<div brnComboboxItem value="plum" data-testid="plum">plum</div>
						</div>
					} @else {
						@for (item of items; track item) {
							<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
						}
					}
				</div>
			</div>
		</div>
	`,
})
class MultipleOutsideHost {
	public readonly items = ['apple', 'banana', 'cherry'];
	public readonly grouped = signal(false);
	public readonly initial = signal<readonly string[]>([]);
	public readonly values: unknown[] = [];
}

describe('BrnCombobox multiple highlight anchor, ported from ComboboxRoot.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	async function popup(initial: readonly string[]): Promise<ComponentFixture<MultiplePopupHost>> {
		const created = await brnMultiplePopup(initial);
		fixture = created;
		return created;
	}

	async function outside(initial: readonly string[], grouped: boolean): Promise<ComponentFixture<MultipleOutsideHost>> {
		const created = TestBed.createComponent(MultipleOutsideHost);
		fixture = created;
		created.componentInstance.initial.set(initial);
		created.componentInstance.grouped.set(grouped);
		await settle(created);
		await userEvent.click(input());
		return created;
	}

	it('should handle multiple selection [cbx-345]', async () => {
		const created = await outside([], false);
		await until(created, () => {
			expect(get('apple').checkVisibility()).toBe(true);
		});
		await userEvent.click(get('apple'));
		await until(created, () => {
			expect(created.componentInstance.values).toEqual([['apple']]);
		});
		await userEvent.click(get('banana'));
		await until(created, () => {
			expect(created.componentInstance.values).toEqual([['apple'], ['apple', 'banana']]);
		});
	});

	it('opens with an empty input and highlights the first selected item (input inside popup) [cbx-346]', async () => {
		const created = await popup(['apple', 'banana']);
		await brnOpenedFromTrigger(created);
		const apple = get('apple');
		expect(input().value).toBe('');
		expect(apple.getAttribute('aria-selected')).toBe('true');
		expect(get('banana').getAttribute('aria-selected')).toBe('true');
		await until(created, () => {
			expect(apple.hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(apple.id);
			expect(created.componentInstance.highlights).toContainEqual({ value: 'apple', index: 0, reason: 'none' });
		});
	});

	it('anchors the highlight to the first selected item in rendered order regardless of value order [cbx-347]', async () => {
		const created = await popup(['banana', 'apple', 'cherry']);
		await brnOpenedFromTrigger(created);
		const apple = get('apple');
		await until(created, () => {
			expect(apple.hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(apple.id);
		});
		expect(get('banana').hasAttribute('data-highlighted')).toBe(false);
		expect(get('cherry').hasAttribute('data-highlighted')).toBe(false);
	});

	it('anchors the highlight to the first selected item with individually rendered items [cbx-348]', async () => {
		const created = await outside(['banana', 'apple', 'cherry'], false);
		await until(created, () => {
			expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(get('apple').id);
		});
		expect(get('banana').hasAttribute('data-highlighted')).toBe(false);
		expect(get('cherry').hasAttribute('data-highlighted')).toBe(false);
	});

	it('anchors to the first selected item in rendered order across groups [cbx-349]', async () => {
		const created = await outside(['spinach', 'plum'], true);
		await until(created, () => {
			expect(get('spinach').hasAttribute('data-highlighted')).toBe(true);
			expect(input().getAttribute('aria-activedescendant')).toBe(get('spinach').id);
		});
		expect(get('plum').hasAttribute('data-highlighted')).toBe(false);
	});

	it('continues arrow navigation from the anchor rather than the top of the list [cbx-352]', async () => {
		const created = await popup(['banana', 'cherry']);
		await brnOpenedFromTrigger(created);
		const banana = get('banana');
		await until(created, () => {
			expect(banana.hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.keyboard('{ArrowDown}');
		await until(created, () => {
			expect(get('cherry').hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.keyboard('{ArrowUp}');
		await until(created, () => {
			expect(banana.hasAttribute('data-highlighted')).toBe(true);
		});
	});
});
