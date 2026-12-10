import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			<input brnFieldControl [forceInvalid]="forced()" />
			<div brnFieldError match data-testid="error">Enter a valid name.</div>
		</div>
	`,
})
class ForcedInputHost {
	public readonly forced = signal(false);
}

describe('a field control the application marks invalid', () => {
	it('marks the field and its error part invalid, and clears both when unmarked', async () => {
		const { fixture } = await render(ForcedInputHost);
		const field = screen.getByTestId('field');
		const error = screen.getByTestId('error');
		expect(field).not.toHaveAttribute('data-invalid');

		fixture.componentInstance.forced.set(true);
		await fixture.whenStable();
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
		expect(field).toHaveAttribute('data-invalid');
		expect(error).toHaveAttribute('data-invalid');

		fixture.componentInstance.forced.set(false);
		await fixture.whenStable();
		expect(field).not.toHaveAttribute('data-invalid');
		expect(error).not.toHaveAttribute('data-invalid');
	});
});
