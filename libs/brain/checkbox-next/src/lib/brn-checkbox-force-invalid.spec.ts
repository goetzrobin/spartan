import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCheckboxImports } from '../index';

@Component({
	imports: [BrnFieldImports, BrnCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			<brn-checkbox [forceInvalid]="forced()" />
			<div brnFieldError match data-testid="error">Accept the terms.</div>
		</div>
	`,
})
class ForcedCheckboxHost {
	public readonly forced = signal(false);
}

describe('a checkbox the application marks invalid inside a field', () => {
	it('marks the field and its error part invalid, and clears both when unmarked', async () => {
		const { fixture } = await render(ForcedCheckboxHost);
		const field = screen.getByTestId('field');
		const error = screen.getByTestId('error');
		const checkbox = screen.getByRole('checkbox');
		expect(field).not.toHaveAttribute('data-invalid');
		expect(error).not.toHaveAttribute('data-invalid');

		fixture.componentInstance.forced.set(true);
		await fixture.whenStable();
		expect(checkbox).toHaveAttribute('data-invalid');
		expect(field).toHaveAttribute('data-invalid');
		expect(error).toHaveAttribute('data-invalid');

		fixture.componentInstance.forced.set(false);
		await fixture.whenStable();
		expect(checkbox).not.toHaveAttribute('data-invalid');
		expect(field).not.toHaveAttribute('data-invalid');
		expect(error).not.toHaveAttribute('data-invalid');
	});

	it('is not marked valid while the application marks it invalid', async () => {
		const { rerender } = await render(
			`<div brnField validationMode="onChange" [validate]="validate"><brn-checkbox [forceInvalid]="forced" /></div>`,
			{
				imports: [...BrnFieldImports, ...BrnCheckboxImports],
				componentProperties: { validate: () => null, forced: false },
			},
		);
		const checkbox = screen.getByRole('checkbox');
		await userEvent.setup().click(checkbox);
		await waitFor(() => {
			expect(checkbox).toHaveAttribute('data-valid');
		});

		await rerender({ componentProperties: { forced: true }, partialUpdate: true });
		await waitFor(() => {
			expect(checkbox).toHaveAttribute('data-invalid');
		});
		expect(checkbox).not.toHaveAttribute('data-valid');
	});
});
