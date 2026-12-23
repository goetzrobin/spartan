import { ChangeDetectionStrategy, Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { HlmComboboxImports } from '../index';

@Component({
	selector: 'hlm-combobox-list-id-host',
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox [defaultOpen]="true">
			<input hlmComboboxInput aria-label="Character" />
			<div hlmComboboxContent *hlmComboboxPortal>
				<div hlmComboboxList id="characters"><div hlmComboboxItem value="Doc Brown">Doc Brown</div></div>
			</div>
		</div>
	`,
})
class ListIdHost {}

describe('the id of the helm combobox list', () => {
	it('is the one of the app, and the input names it', async () => {
		await render(ListIdHost);
		expect((await screen.findByRole('listbox')).id).toBe('characters');
		expect(screen.getByRole('combobox').getAttribute('aria-controls')).toBe('characters');
	});
});
