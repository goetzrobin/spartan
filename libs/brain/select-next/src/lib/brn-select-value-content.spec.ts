import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';

const FONTS = { sans: 'Sans-serif', serif: 'Serif' };

async function show(root: string, value: string, properties: Record<string, unknown> = {}) {
	return render(
		`<div brnSelect ${root}>
			<button brnSelectTrigger data-testid="trigger">
				<brn-select-value data-testid="value" #selected="brnSelectValue" ${value}</brn-select-value>
			</button>
			<div brnSelectPopup *brnSelectPortal><div brnSelectItem value="1">one</div></div>
		</div>`,
		{ imports: [...BrnSelectImports], componentProperties: { fonts: FONTS, ...properties } },
	);
}

function text(): string {
	return (screen.getByTestId('value').textContent ?? '').replace(/\s+/g, ' ').trim();
}

describe('<Select.Value /> with content of its own', () => {
	describe('prop: children', () => {
		it('accepts a function with a value parameter [sel-388]', async () => {
			const children = vi.fn((value: unknown) => value);
			await show(`value="1" [items]="{ '1': 'one' }"`, '>{{ children(selected.value()) }}', { children });

			expect(text()).toBe('1');
			expect(children.mock.calls[0]?.[0]).toBe('1');
			expect(children.mock.calls.at(-1)?.[0]).toBe('1');
		});

		it('overrides the text when children is a string [sel-389]', async () => {
			await show('value="1"', '>one');
			expect(text()).toBe('one');
		});
	});

	describe('prop: children (takes precedence over items)', () => {
		it('uses children string over items object [sel-402]', async () => {
			await show('value="sans" [items]="fonts"', '>Custom Text');
			expect(text()).toBe('Custom Text');
		});

		it('uses children function over items array [sel-403]', async () => {
			const items = [
				{ value: 'sans', label: 'Sans-serif' },
				{ value: 'serif', label: 'Serif' },
			];
			await show('value="sans" [items]="items"', '>Custom: {{ selected.value() }}', { items });
			expect(text()).toBe('Custom: sans');
		});
	});

	it('changes text when the value changes [sel-404]', async () => {
		const { fixture } = await render(
			`<button (click)="value = '1'">set 1</button>
			<button (click)="value = '2'">set 2</button>
			<button (click)="value = null">set null</button>
			<div brnSelect [value]="value">
				<button brnSelectTrigger>
					<brn-select-value data-testid="value" #selected="brnSelectValue">{{ selected.value() ?? 'initial' }}</brn-select-value>
				</button>
			</div>`,
			{ imports: [...BrnSelectImports], componentProperties: { value: null } },
		);
		const press = async (name: string): Promise<void> => {
			await userEvent.click(screen.getByRole('button', { name }));
			await fixture.whenStable();
		};
		expect(text()).toBe('initial');

		await press('set 1');
		expect(text()).toBe('1');
		await press('set 2');
		expect(text()).toBe('2');
		await press('set null');
		expect(text()).toBe('initial');
	});

	describe('prop: multiple', () => {
		it('children function receives array of values in multiple mode [sel-411]', async () => {
			const children = vi.fn((values: unknown) => (Array.isArray(values) ? values.join(' + ') : values));
			await show(
				`multiple [value]="['sans', 'serif']" [items]="fonts"`,
				'>Selected: {{ children(selected.value()) }}',
				{ children },
			);

			expect(children.mock.calls.at(-1)?.[0]).toEqual(['sans', 'serif']);
			expect(text()).toBe('Selected: sans + serif');
		});

		it('children prop takes precedence over items in multiple mode [sel-412]', async () => {
			await show(`multiple [value]="['sans', 'serif']" [items]="fonts"`, '>Custom Multiple Text');
			expect(text()).toBe('Custom Multiple Text');
		});

		it('defaults to empty array when no value is provided [sel-413]', async () => {
			const renderValue = vi.fn();
			await show('multiple', '>{{ renderValue(selected.value()) }}', { renderValue });
			expect(renderValue.mock.calls.at(-1)?.[0]).toEqual([]);
		});
	});

	describe('prop: placeholder', () => {
		it('children prop takes precedence over placeholder [sel-417]', async () => {
			await show('', 'placeholder="Select an option">Custom Text');
			expect(text()).toBe('Custom Text');
		});

		it('children function takes precedence over placeholder [sel-418]', async () => {
			await show('', `placeholder="Select an option">{{ selected.value() || 'Function fallback' }}`);
			expect(text()).toBe('Function fallback');
		});
	});

	describe('differs from Base UI: a label or a placeholder with markup is content of the value, not a prop', () => {
		it('supports ReactNode labels in items object [sel-393]', async () => {
			await show(
				'value="sans"',
				`>@switch (selected.value()) {
				@case ('sans') { <span data-testid="label">Sans-serif</span> }
				@case ('serif') { <span data-testid="label">Serif</span> }
			}`,
			);
			expect(screen.getByTestId('value')).toContainElement(screen.getByTestId('label'));
			expect(screen.getByTestId('label')).toHaveTextContent('Sans-serif');
		});

		it('supports ReactNode labels in items array [sel-398]', async () => {
			await show(
				'value="bold"',
				`>@switch (selected.value()) {
				@case ('bold') { <strong>Bold Text</strong> }
				@case ('italic') { <em>Italic Text</em> }
			}`,
			);
			expect(screen.getByTestId('value').querySelector('strong')).toHaveTextContent('Bold Text');
			expect(screen.getByTestId('value').querySelector('em')).toBeNull();
		});

		it('supports ReactNode labels for multiple selections [sel-407]', async () => {
			await show(
				`multiple [value]="['bold', 'italic']"`,
				`>@for (value of listed(selected.value()); track value; let last = $last) {
					@switch (value) {
						@case ('bold') { <strong>Bold Text</strong> }
						@case ('italic') { <em>Italic Text</em> }
					}{{ last ? '' : ', ' }}
				}`,
				{ listed: (value: unknown) => value },
			);
			const value = screen.getByTestId('value');
			expect(value.querySelector('strong')).toHaveTextContent('Bold Text');
			expect(value.querySelector('em')).toHaveTextContent('Italic Text');
			expect(text().replace(' ,', ',')).toBe('Bold Text, Italic Text');
		});

		it('supports ReactNode as placeholder [sel-423]', async () => {
			await show('', `>@if (selected.value() === null) { <span data-testid="placeholder">Select an option</span> }`);
			expect(screen.getByTestId('placeholder')).toHaveTextContent('Select an option');
			expect(screen.getByTestId('value')).toHaveAttribute('data-placeholder', '');
		});
	});
});
