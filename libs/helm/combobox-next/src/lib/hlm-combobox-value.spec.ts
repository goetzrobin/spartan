import { render, screen } from '@testing-library/angular';
import { HlmComboboxImports } from '../index';

const FONTS = [
	{ value: 'sans', label: 'Sans-serif' },
	{ value: 'serif', label: 'Serif' },
];

async function show(root: string, value: string): Promise<void> {
	await render(
		`<div hlmCombobox [items]="fonts" ${root}>
			<button hlmComboboxTrigger><hlm-combobox-value data-testid="value" #selected="hlmComboboxValue" ${value}</hlm-combobox-value></button>
		</div>`,
		{ imports: [...HlmComboboxImports], componentProperties: { fonts: FONTS } },
	);
}

function text(): string {
	return (screen.getByTestId('value').textContent ?? '').trim();
}

describe('HlmComboboxValue', () => {
	it('displays the label that the items array has for the selected value', async () => {
		await show('defaultValue="serif"', '>');
		expect(text()).toBe('Serif');
		expect(screen.getByTestId('value')).toHaveAttribute('data-slot', 'combobox-value');
	});

	it('displays the placeholder while no value is selected', async () => {
		await show('', 'placeholder="Select a font">');
		expect(text()).toBe('Select a font');
	});

	it('displays its own content in place of the label, and gives the selected value to it', async () => {
		await show('defaultValue="serif"', '>Font: {{ selected.value() }}');
		expect(text()).toBe('Font: serif');
	});
});
