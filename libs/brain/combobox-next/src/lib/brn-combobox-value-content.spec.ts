import { render, screen } from '@testing-library/angular';
import { BrnComboboxImports } from '../index';

async function show(root: string, value: string, properties: Record<string, unknown> = {}) {
	return render(
		`<div brnCombobox ${root}>
			<button brnComboboxTrigger data-testid="trigger">
				<brn-combobox-value #selected="brnComboboxValue" ${value}</brn-combobox-value>
			</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input brnComboboxInput />
				<div brnComboboxList><div brnComboboxItem value="option1">Option 1</div></div>
			</div>
		</div>`,
		{ imports: [...BrnComboboxImports], componentProperties: properties },
	);
}

function text(): string {
	return (screen.getByTestId('trigger').textContent ?? '').replace(/\s+/g, ' ').trim();
}

describe('<Combobox.Value /> with content of its own', () => {
	describe('prop: children', () => {
		it('renders current selected value via function child [cbx-716]', async () => {
			const children = vi.fn((value: unknown) => value);
			await show('defaultValue="b"', '><div data-testid="value">{{ children(selected.value()) }}</div>', {
				children,
			});

			expect(screen.getByTestId('value')).toHaveTextContent('b');
			expect(children.mock.calls.at(-1)?.[0]).toBe('b');
		});

		it('renders function child with null when no value selected [cbx-717]', async () => {
			const children = vi.fn((value: unknown) => (value === null ? 'null' : String(value)));
			await show('', '><div data-testid="value">{{ children(selected.value()) }}</div>', { children });

			expect(screen.getByTestId('value')).toHaveTextContent('null');
			expect(children.mock.calls.at(-1)?.[0]).toBeNull();
		});

		it('renders function child with complex objects [cbx-718]', async () => {
			const initial = { id: 1, name: 'Test', nested: { data: 'value' } };
			const children = (value: typeof initial | null): string =>
				value === null ? 'No value' : `${value.name} (${value.id})`;
			await show('[defaultValue]="initial"', '><div data-testid="value">{{ children(selected.value()) }}</div>', {
				initial,
				children,
			});

			expect(screen.getByTestId('value')).toHaveTextContent('Test (1)');
		});

		it('overrides the value display when children is a static ReactNode [cbx-719]', async () => {
			await show('defaultValue="test-value"', '>Custom Display Text');
			expect(text()).toBe('Custom Display Text');
		});

		it('renders complex ReactNode children [cbx-720]', async () => {
			await show(
				'defaultValue="test"',
				'><span data-testid="complex"><strong>Bold</strong> and <em>italic</em> text</span>',
			);

			const element = screen.getByTestId('complex');
			expect(element.querySelector('strong')).toHaveTextContent('Bold');
			expect(element.querySelector('em')).toHaveTextContent('italic');
			expect(text()).toBe('Bold and italic text');
		});
	});

	describe('prop: placeholder', () => {
		it('children prop takes precedence over placeholder [cbx-742]', async () => {
			await show('', 'placeholder="Select an option">Custom Text');
			expect(text()).toBe('Custom Text');
		});

		it('children function takes precedence over placeholder [cbx-743]', async () => {
			await show('', `placeholder="Select an option">{{ selected.value() || 'Function fallback' }}`);
			expect(text()).toBe('Function fallback');
		});
	});

	describe('differs from Base UI: a label or a placeholder with markup is content of the value, not a prop', () => {
		it('renders ReactNode label from selected value object [cbx-722]', async () => {
			await show(
				'[defaultValue]="initial"',
				'><span data-testid="label-node">Formatted {{ selected.value().label }}</span>',
				{ initial: { value: 'test', label: 'Label' } },
			);
			expect(screen.getByTestId('trigger')).toContainElement(screen.getByTestId('label-node'));
			expect(screen.getByTestId('label-node')).toHaveTextContent('Formatted Label');
		});

		it('supports ReactNode labels in items array [cbx-728]', async () => {
			const items = [
				{ value: 'bold', label: 'Bold Text' },
				{ value: 'italic', label: 'Italic Text' },
			];
			await show(
				'[items]="items" [defaultValue]="items[0]"',
				`>@switch (selected.value().value) {
					@case ('bold') { <strong>{{ selected.value().label }}</strong> }
					@case ('italic') { <em>{{ selected.value().label }}</em> }
				}`,
				{ items },
			);
			expect(screen.getByTestId('trigger').querySelector('strong')).toHaveTextContent('Bold Text');
			expect(screen.getByTestId('trigger').querySelector('em')).toBeNull();
		});

		it('supports ReactNode labels for multiple selections [cbx-734]', async () => {
			const items = [
				{ value: 'bold', label: 'Bold Text' },
				{ value: 'italic', label: 'Italic Text' },
			];
			await show(
				'multiple [items]="items" [defaultValue]="items"',
				`>@for (item of selected.value(); track item.value; let last = $last) {
					@switch (item.value) {
						@case ('bold') { <strong>{{ item.label }}</strong> }
						@case ('italic') { <em>{{ item.label }}</em> }
					}{{ last ? '' : ', ' }}
				}`,
				{ items },
			);
			const trigger = screen.getByTestId('trigger');
			expect(trigger.querySelector('strong')).toHaveTextContent('Bold Text');
			expect(trigger.querySelector('em')).toHaveTextContent('Italic Text');
			expect(text().replace(' ,', ',')).toBe('Bold Text, Italic Text');
		});

		it('supports ReactNode as placeholder [cbx-746]', async () => {
			await show('', `>@if (selected.value() === null) { <span data-testid="placeholder">Select an option</span> }`);
			expect(screen.getByTestId('placeholder')).toHaveTextContent('Select an option');
			expect(screen.getByTestId('trigger')).toHaveAttribute('data-placeholder', '');
		});
	});
});
