import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { render, screen } from '@testing-library/angular';
import { BrnSwitchImports } from '../index';

@Component({
	imports: [BrnFieldImports, BrnSwitchImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			<brn-switch [forceInvalid]="forced()" />
			<div brnFieldError match data-testid="error">Accept the terms.</div>
		</div>
	`,
})
class ForcedSwitchHost {
	public readonly forced = signal(false);
}

describe('a switch the application marks invalid inside a field', () => {
	it('marks the field and its error part invalid, and clears both when unmarked', async () => {
		const { fixture } = await render(ForcedSwitchHost);
		const field = screen.getByTestId('field');
		const error = screen.getByTestId('error');
		const control = screen.getByRole('switch');
		expect(field).not.toHaveAttribute('data-invalid');
		expect(error).not.toHaveAttribute('data-invalid');

		fixture.componentInstance.forced.set(true);
		await fixture.whenStable();
		expect(control).toHaveAttribute('data-invalid');
		expect(field).toHaveAttribute('data-invalid');
		expect(error).toHaveAttribute('data-invalid');

		fixture.componentInstance.forced.set(false);
		await fixture.whenStable();
		expect(control).not.toHaveAttribute('data-invalid');
		expect(field).not.toHaveAttribute('data-invalid');
		expect(error).not.toHaveAttribute('data-invalid');
	});
});
