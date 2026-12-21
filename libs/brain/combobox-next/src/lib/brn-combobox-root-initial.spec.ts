import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox disabled>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
					<div brnComboboxItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class DisabledHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@switch (variant()) {
			@case ('default') {
				<div brnCombobox defaultValue="apple"><input brnComboboxInput data-testid="input" /></div>
			}
			@case ('items') {
				<div brnCombobox [items]="objects" [defaultValue]="objects[0]">
					<input brnComboboxInput data-testid="input" />
				</div>
			}
			@case ('controlled') {
				<div brnCombobox value="banana"><input brnComboboxInput data-testid="input" /></div>
			}
			@case ('default-input') {
				<div brnCombobox defaultValue="apple" defaultInputValue="x">
					<input brnComboboxInput data-testid="input" />
				</div>
			}
			@case ('input') {
				<div brnCombobox value="apple" inputValue="x"><input brnComboboxInput data-testid="input" /></div>
			}
		}
	`,
})
class InitialHost {
	public readonly variant = signal<'default' | 'items' | 'controlled' | 'default-input' | 'input'>('default');
	public readonly objects = [{ value: 'apple', label: 'Apple' }];
}

describe('ComboboxRoot.test.tsx › prop: disabled on the rewrite', () => {
	let fixture: ComponentFixture<DisabledHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('should render disabled state on all interactive components [cbx-410]', async () => {
		fixture = TestBed.createComponent(DisabledHost);
		await settle(fixture);
		expect(input().hasAttribute('disabled')).toBe(true);
		expect(get('trigger').hasAttribute('disabled')).toBe(true);
		await userEvent.click(get('trigger'), { force: true });
		await settle(fixture);
		expect(find('popup')).toBeNull();
	});

	it('should not open popup when disabled [cbx-411]', async () => {
		fixture = TestBed.createComponent(DisabledHost);
		await settle(fixture);
		await userEvent.click(input(), { force: true });
		await settle(fixture);
		expect(find('popup')).toBeNull();
		await userEvent.click(get('trigger'), { force: true });
		await settle(fixture);
		expect(find('popup')).toBeNull();
	});

	it('should prevent keyboard interactions when disabled [cbx-412]', async () => {
		fixture = TestBed.createComponent(DisabledHost);
		await settle(fixture);
		input().focus();
		await userEvent.keyboard('a');
		await settle(fixture);
		expect(find('popup')).toBeNull();
	});
});

describe('ComboboxRoot.test.tsx › initial input value derivation on the rewrite', () => {
	let fixture: ComponentFixture<InitialHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(variant: ReturnType<InitialHost['variant']>): Promise<void> {
		fixture = TestBed.createComponent(InitialHost);
		fixture.componentInstance.variant.set(variant);
		await settle(fixture);
	}

	it('derives input from defaultValue on first mount when unspecified [cbx-430]', async () => {
		await mount('default');
		expect(input().value).toBe('apple');
	});

	it('derives input from defaultValue on first mount with items prop [cbx-431]', async () => {
		await mount('items');
		expect(input().value).toBe('Apple');
	});

	it('derives input from controlled value on first mount when unspecified [cbx-432]', async () => {
		await mount('controlled');
		expect(input().value).toBe('banana');
	});

	it('defaultInputValue overrides derivation when provided [cbx-433]', async () => {
		await mount('default-input');
		expect(input().value).toBe('x');
	});

	it('inputValue overrides derivation when provided [cbx-434]', async () => {
		await mount('input');
		expect(input().value).toBe('x');
	});
});
