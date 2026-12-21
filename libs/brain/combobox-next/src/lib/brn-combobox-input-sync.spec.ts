import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { input, settle } from './brn-combobox-testing.test';

interface Fruit {
	readonly value: string;
	readonly label: string;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items()" [value]="value()" [itemToStringLabel]="label()">
			<input brnComboboxInput data-testid="input" />
		</div>
	`,
})
class SyncHost {
	public readonly items = signal<readonly unknown[]>([]);
	public readonly value = signal<unknown>(null);
	public readonly label = signal<((item: never) => string) | undefined>(undefined);
}

describe('ComboboxRoot.test.tsx › input value synchronization on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('re-derives input when items array changes [cbx-439]', async () => {
		const created = TestBed.createComponent(SyncHost);
		fixture = created;
		const host = created.componentInstance;
		const initial: readonly Fruit[] = [
			{ value: 'a', label: 'Apple' },
			{ value: 'b', label: 'Banana' },
		];
		host.items.set(initial);
		host.value.set(initial[0]);
		await settle(fixture);
		expect(input().value).toBe('Apple');
		const next: readonly Fruit[] = [
			{ value: 'a', label: 'Apricot' },
			{ value: 'b', label: 'Banana' },
			{ value: 'c', label: 'Cherry' },
		];
		host.items.set(next);
		host.value.set(next[0]);
		await settle(fixture);
		expect(input().value).toBe('Apricot');
		const same: readonly Fruit[] = [
			{ value: 'a', label: 'Ambrosia' },
			{ value: 'b', label: 'Blue Java' },
			{ value: 'c', label: 'Clementine' },
		];
		host.items.set(same);
		host.value.set(same[0]);
		await settle(fixture);
		expect(input().value).toBe('Ambrosia');
	});
});
