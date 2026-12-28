import { render, screen } from '@testing-library/angular';
import { BrnSelectImports, type BrnSelectItems } from '../index';

const GROUPS: BrnSelectItems = [
	{
		value: 'fonts',
		items: [
			{ value: 'sans', label: 'Sans-serif' },
			{ value: 'serif', label: 'Serif' },
		],
	},
	{
		value: 'sizes',
		items: [
			{ value: null, label: 'No size' },
			{ value: 'large', label: 'Large' },
		],
	},
];

async function show(root: string, value = ''): Promise<void> {
	await render(
		`<div brnSelect [items]="groups" ${root}>
			<button brnSelectTrigger><brn-select-value data-testid="value" ${value} /></button>
		</div>`,
		{ imports: [...BrnSelectImports], componentProperties: { groups: GROUPS } },
	);
}

function text(): string {
	return (screen.getByTestId('value').textContent ?? '').trim();
}

describe('<Select.Value /> with grouped items', () => {
	it('displays the label of an item that is inside a group', async () => {
		await show('value="serif"');
		expect(text()).toBe('Serif');
	});

	it('displays the label of an item that is inside a later group', async () => {
		await show('value="large"');
		expect(text()).toBe('Large');
	});

	it('displays the label of the null item of a group when no value is selected', async () => {
		await show('');
		expect(text()).toBe('No size');
	});

	it('displays the label of the null item of a group in place of the placeholder', async () => {
		await show('', 'placeholder="Select a size"');
		expect(text()).toBe('No size');
	});

	it('displays comma-separated labels of items from two groups', async () => {
		await show(`multiple [value]="['sans', 'large']"`);
		expect(text()).toBe('Sans-serif, Large');
	});
});
