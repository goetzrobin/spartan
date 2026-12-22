import { render } from '@testing-library/angular';
import { HlmAutocompleteImports } from '../index';

describe('HlmAutocompleteInput without an input group', () => {
	it('keeps its own slot and the outline of the browser, because no box around it shows the focus', async () => {
		const { container } = await render(`<div hlmAutocomplete><input hlmAutocompleteInput /></div>`, {
			imports: [...HlmAutocompleteImports],
		});
		const input = container.querySelector('[role="combobox"]');
		expect(input).toHaveAttribute('data-slot', 'autocomplete-input');
		expect(input?.className).toBe('w-auto');
	});
});
