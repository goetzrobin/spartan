import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, brnComboboxItems } from '../index';

const FONTS = [
	{ value: 'sans', label: 'Sans-serif' },
	{ value: 'serif', label: 'Serif' },
	{ value: 'mono', label: 'Monospace' },
];

async function show(root: string, properties: Record<string, unknown> = {}, value = '') {
	return render(
		`<div brnCombobox ${root}>
			<button brnComboboxTrigger data-testid="value"><brn-combobox-value ${value} /></button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput />
				<div brnComboboxList><div brnComboboxItem value="option1">Option 1</div></div>
			</div>
		</div>`,
		{ imports: [...BrnComboboxImports], componentProperties: properties },
	);
}

function text(): string {
	return (screen.getByTestId('value').textContent ?? '').trim();
}

describe('<Combobox.Value />', () => {
	describe('selected value with label property', () => {
		it('renders label from selected value object [cbx-721]', async () => {
			await show('[defaultValue]="initial"', { initial: { value: 'test', label: 'Test Label' } });
			expect(text()).toBe('Test Label');
		});

		it('handles selected value with null label [cbx-723]', async () => {
			await show('[defaultValue]="initial"', { initial: { value: 'test', label: null } });
			expect(text()).toBe('test');
		});
	});

	describe('items array format', () => {
		it('renders null item label from items array when no value selected [cbx-724]', async () => {
			const items = [
				{ value: null, label: 'Select item' },
				{ value: 'a', label: 'A' },
			];
			await show('[items]="items"', { items });
			expect(text()).toBe('Select item');
		});

		it('renders null item label when input is inside popup and no defaultValue [cbx-725]', async () => {
			const items = [
				{ value: null, label: 'Select country' },
				{ value: 'united-kingdom', label: 'United Kingdom' },
			];
			await show('[items]="items"', { items });
			expect(screen.getByTestId('value')).toHaveAttribute('role', 'combobox');
			expect(text()).toBe('Select country');
		});

		it('displays the label from items array when value is selected [cbx-726]', async () => {
			await show('[items]="items" [defaultValue]="items[1]"', { items: FONTS });
			expect(text()).toBe('Serif');
		});

		it('updates the label when value changes with items array [cbx-727]', async () => {
			const { fixture } = await render(
				`<button (click)="value = items[1]">serif</button>
				<button (click)="value = items[2]">mono</button>
				<button (click)="value = null">clear</button>
				<div brnCombobox [items]="items" [value]="value" (valueChange)="value = $event">
					<button brnComboboxTrigger data-testid="value"><brn-combobox-value /></button>
				</div>`,
				{ imports: [...BrnComboboxImports], componentProperties: { items: FONTS, value: FONTS[0] } },
			);
			const press = async (name: string): Promise<void> => {
				await userEvent.click(screen.getByRole('button', { name }));
				await fixture.whenStable();
			};
			expect(text()).toBe('Sans-serif');

			await press('serif');
			expect(text()).toBe('Serif');
			await press('mono');
			expect(text()).toBe('Monospace');
			await press('clear');
			expect(text()).toBe('');
		});

		it('handles duplicate values in items array (uses first match) [cbx-729]', async () => {
			const items = [
				{ value: 'test', label: 'First Label' },
				{ value: 'test', label: 'Second Label' },
				{ value: 'other', label: 'Other' },
			];
			await show('[items]="items" [defaultValue]="items[0]"', { items });
			expect(text()).toBe('First Label');
		});

		it('is not stale after items are updated [cbx-730]', async () => {
			const a = { value: 'a', label: 'a' };
			const b = { value: 'b', label: 'b' };
			const c = { value: 'c', label: 'c' };
			const { fixture } = await render(
				`<button (click)="a.label = 'a new'; items = [a, b, c]">update</button>
				<button (click)="value = c">select c</button>
				<div brnCombobox [items]="items" [value]="value" (valueChange)="value = $event">
					<button brnComboboxTrigger data-testid="value"><brn-combobox-value /></button>
				</div>`,
				{ imports: [...BrnComboboxImports], componentProperties: { a, b, c, items: [a, b], value: a } },
			);
			const press = async (name: string): Promise<void> => {
				await userEvent.click(screen.getByRole('button', { name }));
				await fixture.whenStable();
			};
			expect(text()).toBe('a');

			await press('update');
			expect(text()).toBe('a new');
			await press('select c');
			expect(text()).toBe('c');
		});
	});

	describe('grouped items', () => {
		it('handles grouped items correctly [cbx-731]', async () => {
			const items = [
				{ value: 'fonts', items: [FONTS[0], FONTS[1]] },
				{
					value: 'sizes',
					items: [
						{ value: 'small', label: 'Small' },
						{ value: 'large', label: 'Large' },
					],
				},
			];
			await show('[items]="items" [defaultValue]="items[0].items[1]"', { items });
			expect(text()).toBe('Serif');
		});

		it('handles null items in grouped structure [cbx-732]', async () => {
			const items = [
				{
					value: 'options',
					items: [
						{ value: null, label: 'None selected' },
						{ value: 'option1', label: 'Option 1' },
					],
				},
			];
			await show('[items]="items"', { items });
			expect(text()).toBe('None selected');
		});
	});

	describe('multiple selection', () => {
		it('displays comma-separated labels from items array [cbx-733]', async () => {
			await show('multiple [items]="items" [defaultValue]="initial"', { items: FONTS, initial: [FONTS[0], FONTS[1]] });
			expect(text()).toBe('Sans-serif, Serif');
		});

		it('falls back to raw values when items are not provided [cbx-735]', async () => {
			await show('multiple [defaultValue]="initial"', { initial: ['serif', 'mono'] });
			expect(text()).toBe('serif, mono');
		});
	});

	describe('a plain value that the items array lists', () => {
		it('displays the label of the first item with that value', async () => {
			const items = [...FONTS, { value: 'serif', label: 'Second Serif' }];
			await show('[items]="items" defaultValue="serif"', { items });
			expect(text()).toBe('Serif');
		});

		it('displays the label of an item inside a later group', async () => {
			const items = [
				{ value: 'fonts', items: [FONTS[0]] },
				{ value: 'more', items: [FONTS[2]] },
			];
			await show('[items]="items" defaultValue="mono"', { items });
			expect(text()).toBe('Monospace');
		});

		it('displays comma-separated labels in multiple mode', async () => {
			await show('multiple [items]="items" [defaultValue]="initial"', { items: FONTS, initial: ['sans', 'mono'] });
			expect(text()).toBe('Sans-serif, Monospace');
		});

		it('displays the raw value when no item has that value', async () => {
			await show('[items]="items" defaultValue="cursive"', { items: FONTS });
			expect(text()).toBe('cursive');
		});
	});

	describe('primitive values', () => {
		it('handles string values correctly [cbx-736]', async () => {
			await show('defaultValue="test-string"');
			expect(text()).toBe('test-string');
		});

		it('handles number values correctly [cbx-737]', async () => {
			await show('[defaultValue]="42"');
			expect(text()).toBe('42');
		});

		it('handles boolean values correctly [cbx-738]', async () => {
			await show('[defaultValue]="true"');
			expect(text()).toBe('true');
		});
	});

	describe('prop: itemToStringLabel', () => {
		it('uses custom itemToStringLabel function [cbx-739]', async () => {
			const label = (item: { readonly name: string }): string => `Custom: ${item.name}`;
			await show('[defaultValue]="initial" [itemToStringLabel]="label"', {
				initial: { id: 1, name: 'Test Item' },
				label,
			});
			expect(text()).toBe('Custom: Test Item');
		});
	});

	describe('prop: placeholder', () => {
		it('displays placeholder when no value is selected [cbx-740]', async () => {
			await show('', {}, 'placeholder="Select an option"');
			expect(text()).toBe('Select an option');
		});

		it('does not display placeholder when value is selected [cbx-741]', async () => {
			await show('defaultValue="option1"', {}, 'placeholder="Select an option"');
			expect(text()).toBe('option1');
		});

		it('null item label in items takes precedence over placeholder [cbx-744]', async () => {
			const items = [
				{ value: null, label: 'None' },
				{ value: 'option1', label: 'Option 1' },
			];
			await show('[items]="items"', { items }, 'placeholder="Select an option"');
			expect(text()).toBe('None');
		});

		it('uses placeholder when items have null value without label [cbx-745]', async () => {
			const items = [
				{ value: null, label: null },
				{ value: 'option1', label: 'Option 1' },
			];
			await show('[items]="items"', { items }, 'placeholder="Select an option"');
			expect(text()).toBe('Select an option');
		});

		it('displays the placeholder for a collection with accessors, which has no label for no value', async () => {
			const items = brnComboboxItems(
				[
					{ id: null, name: 'None' },
					{ id: 1, name: 'One' },
				],
				{ getValue: (item) => item.id, getLabel: (item) => item.name },
			);
			await show('[items]="items"', { items }, 'placeholder="Select an option"');
			expect(text()).toBe('Select an option');
		});

		it('displays placeholder when multiple mode has empty array [cbx-747]', async () => {
			await show('multiple [defaultValue]="initial"', { initial: [] }, 'placeholder="Select options"');
			expect(text()).toBe('Select options');
		});
	});
});
