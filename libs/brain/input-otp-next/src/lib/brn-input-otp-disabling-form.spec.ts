import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { otpImports, otpSlots, textboxes } from './testing/brn-input-otp-testing.test';

describe('BrnInputOtp when its form disables it as soon as the code is complete', () => {
	it('completes, and shows no slot as focused or active', async () => {
		const control = new FormControl('', { nonNullable: true });
		const completed: string[] = [];
		const { fixture } = await render(
			`<brn-input-otp data-testid="root" length="3" [formControl]="control" (valueComplete)="complete($event)">
				${otpSlots(3)}
			</brn-input-otp>`,
			{
				imports: [...otpImports, ReactiveFormsModule],
				componentProperties: { control, complete: (value: string) => completed.push(value) },
			},
		);
		control.valueChanges.subscribe((value) => {
			if (value.length === 3 && control.enabled) control.disable();
		});
		await userEvent.click(textboxes()[0]);
		await userEvent.keyboard('123');
		await fixture.whenStable();

		expect(completed).toEqual(['123']);
		const marked = (): Element[] =>
			[screen.getByTestId('root'), ...textboxes().slice(0, 3)].filter(
				(element) => element.hasAttribute('data-focused') || element.hasAttribute('data-active'),
			);
		expect(textboxes()[2]).toBeDisabled();
		expect(marked()).toEqual([]);

		textboxes()[2].blur();
		control.enable();
		await fixture.whenStable();
		expect(marked()).toEqual([]);
	});
});
