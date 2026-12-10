import { BrnCheckboxImports } from '@spartan-ng/brain/checkbox-next';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

describe('the data-disabled of a label', () => {
	it('is written by the field label part alone inside a field, from the disabled state of its control', async () => {
		const view = await render(
			`<div brnField>
				<label brnFieldLabel data-testid="label">Terms</label>
				<brn-checkbox [disabled]="disabled" />
			</div>`,
			{ imports: [...BrnFieldImports, ...BrnCheckboxImports], componentProperties: { disabled: true } },
		);
		await view.fixture.whenStable();
		expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', '');
		await view.rerender({ componentProperties: { disabled: false } });
		await view.fixture.whenStable();
		expect(screen.getByTestId('label')).not.toHaveAttribute('data-disabled');
	});

	it('is still marked true or false on a plain label outside a field', async () => {
		const view = await render(
			`<label for="terms" data-testid="label">Terms</label>
			<brn-checkbox id="terms" disabled />`,
			{ imports: [...BrnCheckboxImports] },
		);
		await view.fixture.whenStable();
		expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'true');
	});
});
