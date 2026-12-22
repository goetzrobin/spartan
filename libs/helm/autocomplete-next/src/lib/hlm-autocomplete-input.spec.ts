import { render } from '@testing-library/angular';
import { HlmAutocompleteImports } from '../index';

describe('HlmAutocompleteInput without an input group around it', () => {
	it('keeps its own slot and the outline of the browser, because no box around it shows the focus', async () => {
		const { container } = await render(`<div hlmAutocomplete><input hlmAutocompleteInput /></div>`, {
			imports: [...HlmAutocompleteImports],
		});
		const input = container.querySelector('[role="combobox"]');
		expect(input).toHaveAttribute('data-slot', 'autocomplete-input');
		expect(input?.className).toBe('w-auto');
	});

	it('keeps them inside a popup that is written in the group of the trigger', async () => {
		const { container, fixture } = await render(
			`<div hlmAutocomplete>
				<div hlmAutocompleteInputGroup>
					<button hlmAutocompleteTrigger>Open</button>
					<div hlmAutocompleteContent *hlmAutocompletePortal>
						<input hlmAutocompleteInput />
						<div hlmAutocompleteList></div>
					</div>
				</div>
			</div>`,
			{ imports: [...HlmAutocompleteImports] },
		);
		container.querySelector('button')?.click();
		await fixture.whenStable();
		const input = document.querySelector('[data-slot="autocomplete-content"] input');
		expect(input).toHaveAttribute('data-slot', 'autocomplete-input');
		expect(input?.className).toBe('w-auto');
	});
});
