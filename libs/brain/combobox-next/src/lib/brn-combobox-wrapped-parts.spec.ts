import { ChangeDetectionStrategy, Component, input as componentInput, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	selector: 'brn-wrapped-chip',
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnComboboxChip [attr.data-testid]="'chip-' + name()">
			{{ name() }}
			<button brnComboboxChipRemove [attr.data-testid]="'remove-' + name()">x</button>
		</div>
	`,
})
class WrappedChip {
	public readonly name = componentInput.required<string>();
}

@Component({
	selector: 'brn-wrapped-trigger',
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnComboboxTrigger data-testid="trigger">Open</button>
	`,
})
class WrappedTrigger {}

@Component({
	imports: [BrnComboboxImports, WrappedChip],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [value]="value()" (valueChange)="changed($event)">
			<div brnComboboxChips>
				@for (name of value(); track name) {
					<brn-wrapped-chip [name]="name" />
				}
				<input brnComboboxInput data-testid="input" />
			</div>
		</div>
	`,
})
class WrappedChipsHost {
	public readonly value = signal<readonly string[]>(['a', 'b', 'c']);

	public changed(value: unknown): void {
		if (Array.isArray(value)) this.value.set(value.map(String));
	}
}

@Component({
	imports: [BrnComboboxImports, WrappedTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox name="fruit">
			<brn-wrapped-trigger />
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
			</div>
		</div>
	`,
})
class WrappedTriggerHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [defaultValue]="['outer']">
			<div brnCombobox multiple [defaultValue]="['inner']">
				<div brnComboboxChips>
					<div brnComboboxChip data-testid="inner-chip">inner</div>
					<input brnComboboxInput />
				</div>
			</div>
			<div brnComboboxChips>
				<div brnComboboxChip data-testid="outer-chip">outer</div>
				<input brnComboboxInput data-testid="input" />
			</div>
		</div>
	`,
})
class NestedChipsHost {}

describe('BrnCombobox parts inside an app component', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('moves from the input to the last chip and along the chips', async () => {
		fixture = TestBed.createComponent(WrappedChipsHost);
		await settle(fixture);
		input().focus();
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-c'));
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-b'));
	});

	it('removes the value of the chip whose button is pressed', async () => {
		const created = TestBed.createComponent(WrappedChipsHost);
		fixture = created;
		await settle(fixture);
		await userEvent.click(get('remove-b'));
		await until(fixture, () => {
			expect(created.componentInstance.value()).toEqual(['a', 'c']);
		});
	});

	it('follows the order on the page after the chips were reordered', async () => {
		const created = TestBed.createComponent(WrappedChipsHost);
		fixture = created;
		await settle(fixture);
		created.componentInstance.value.set(['c', 'a', 'b']);
		await settle(fixture);
		input().focus();
		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-a'));
	});

	it('forwards the focus of the hidden input to the trigger', async () => {
		fixture = TestBed.createComponent(WrappedTriggerHost);
		await settle(fixture);
		document.querySelector<HTMLInputElement>('input[name="fruit"]')?.focus();
		expect(document.activeElement).toBe(get('trigger'));
	});

	it('leaves the chips of a nested combobox to that combobox', async () => {
		fixture = TestBed.createComponent(NestedChipsHost);
		await settle(fixture);
		input().focus();
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(get('outer-chip'));
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(input());
	});
});
