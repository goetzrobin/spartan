import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [defaultOpen]="true" (valueChange)="values.push($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					<div brnComboboxItem value="apple" data-testid="apple">apple</div>
				</div>
			</div>
		</div>
	`,
})
class SpaceHost {
	public readonly values: unknown[] = [];
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [defaultValue]="['apple', 'banana', 'cherry']" (valueChange)="changed($event)">
			<div brnComboboxChips>
				@for (chip of rendered(); track chip) {
					<div brnComboboxChip>{{ chip }}</div>
				}
				<input brnComboboxInput data-testid="input" />
			</div>
		</div>
	`,
})
class RenderedChipsHost {
	public readonly value = signal<readonly string[]>(['apple', 'banana', 'cherry']);
	public readonly rendered = signal<readonly string[]>(['apple', 'banana']);
	public readonly values: unknown[] = [];

	public changed(value: unknown): void {
		this.values.push(value);
	}
}

describe('BrnCombobox multiple keys', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('toggles the highlighted item with Space in multiple mode while keeping the popup open [cbx-123]', async () => {
		const created = TestBed.createComponent(SpaceHost);
		fixture = created;
		await settle(fixture);
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(get('apple').hasAttribute('data-selected')).toBe(false);
		expect(input().value).toBe('');
		expect(document.activeElement).toBe(input());

		await userEvent.keyboard(' ');
		await until(fixture, () => {
			expect(created.componentInstance.values.at(-1)).toEqual(['apple']);
			expect(get('apple').hasAttribute('data-selected')).toBe(true);
		});
		expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
		expect(find('list')).not.toBeNull();
		expect(input().value).toBe('');
		expect(document.activeElement).toBe(input());

		await userEvent.keyboard(' ');
		await until(fixture, () => {
			expect(created.componentInstance.values.at(-1)).toEqual([]);
			expect(get('apple').hasAttribute('data-selected')).toBe(false);
		});
		expect(find('list')).not.toBeNull();
		expect(input().value).toBe('');
		expect(document.activeElement).toBe(input());
	});

	it('removes the last rendered chip when pressing Backspace in an empty input [cbx-133]', async () => {
		const created = TestBed.createComponent(RenderedChipsHost);
		fixture = created;
		await settle(fixture);
		await userEvent.click(input());
		await userEvent.keyboard('{Backspace}');
		await until(fixture, () => {
			expect(created.componentInstance.values).toEqual([['apple', 'cherry']]);
		});
	});
});
