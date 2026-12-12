import { fireEvent, render } from '@testing-library/angular';
import { HlmToggleGroup } from './hlm-toggle-group';
import { HlmToggleGroupItem } from './hlm-toggle-group-item';

const imports = [HlmToggleGroup, HlmToggleGroupItem];
const ITEMS = `
	<button hlmToggleGroupItem data-testid="item-1" value="option-1">1</button>
	<button hlmToggleGroupItem data-testid="item-2" value="option-2">2</button>
`;

describe('HlmToggleGroup', () => {
	it('renders with initial unselected state [ngtgg-1]', async () => {
		const { getByTestId, getByRole } = await render(`<hlm-toggle-group>${ITEMS}</hlm-toggle-group>`, { imports });
		expect(getByTestId('item-1')).not.toHaveAttribute('data-pressed');
		expect(getByTestId('item-2')).not.toHaveAttribute('data-pressed');
		expect(getByRole('group')).toHaveAttribute('data-slot', 'toggle-group');
		expect(getByTestId('item-1')).toHaveAttribute('data-slot', 'toggle-group-item');
	});

	it('toggles selection on click [ngtgg-2]', async () => {
		const { getByTestId, fixture } = await render(`<hlm-toggle-group>${ITEMS}</hlm-toggle-group>`, { imports });
		const item1 = getByTestId('item-1');
		fireEvent.click(item1);
		await fixture.whenStable();
		expect(item1).toHaveAttribute('data-pressed');
		fireEvent.click(item1);
		await fixture.whenStable();
		expect(item1).not.toHaveAttribute('data-pressed');
	});

	it('does not toggle when disabled [ngtgg-3]', async () => {
		const { getByTestId, fixture } = await render(`<hlm-toggle-group disabled="true">${ITEMS}</hlm-toggle-group>`, {
			imports,
		});
		const item1 = getByTestId('item-1');
		fireEvent.click(item1);
		await fixture.whenStable();
		expect(item1).not.toHaveAttribute('data-pressed');
		expect(item1).toBeDisabled();
	});

	it('gives its variant, size and spacing to the items', async () => {
		const { getByTestId, getByRole } = await render(
			`<hlm-toggle-group variant="outline" size="sm" spacing="2" orientation="vertical">${ITEMS}</hlm-toggle-group>`,
			{ imports },
		);
		const group = getByRole('group');
		expect(group).toHaveAttribute('data-variant', 'outline');
		expect(group).toHaveAttribute('data-size', 'sm');
		expect(group).toHaveAttribute('data-spacing', '2');
		expect(group).toHaveAttribute('data-orientation', 'vertical');
		const item = getByTestId('item-1');
		expect(item).toHaveAttribute('data-variant', 'outline');
		expect(item).toHaveAttribute('data-size', 'sm');
		expect(item).toHaveAttribute('data-spacing', '2');
		expect(item).toHaveClass('spartan-toggle-group-item');
	});

	it('takes multiple, nullable and the pressed start of an item', async () => {
		const { getByTestId, fixture } = await render(
			`<div hlmToggleGroup multiple nullable="false" [defaultValue]="['option-1']">${ITEMS}</div>`,
			{ imports },
		);
		const item1 = getByTestId('item-1');
		const item2 = getByTestId('item-2');
		expect(item1).toHaveAttribute('data-state', 'on');
		fireEvent.click(item1);
		await fixture.whenStable();
		expect(item1).toHaveAttribute('data-state', 'on');
		fireEvent.click(item2);
		fireEvent.click(item1);
		await fixture.whenStable();
		expect(item1).toHaveAttribute('data-state', 'off');
		expect(item2).toHaveAttribute('data-state', 'on');
	});
});
