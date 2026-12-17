import { Directive } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnInput } from './brn-input';

@Directive({
	selector: 'input[brnTestInput]',
	hostDirectives: [BrnInput],
})
class InputFixture {}

const imports = [InputFixture];

describe('BrnInput, ng-primitives input-component (reusable component)', () => {
	it('generates an id on the underlying input [nginp-1]', async () => {
		await render(`<input brnTestInput />`, { imports });
		expect(screen.getByRole('textbox').id).toMatch(/^brn-field-control.*-\d+$/);
	});

	it('sets the disabled and data-disabled attributes when disabled [nginp-4]', async () => {
		await render(`<input brnTestInput disabled />`, { imports });
		const input = screen.getByRole('textbox');
		expect(input).toBeDisabled();
		expect(input).toHaveAttribute('data-disabled', '');
	});

	it('allows typing text [nginp-6]', async () => {
		const user = userEvent.setup();
		await render(`<input brnTestInput />`, { imports });
		const input = screen.getByRole('textbox');
		await user.click(input);
		await user.type(input, 'Hello World');
		expect(input).toHaveValue('Hello World');
	});
});
