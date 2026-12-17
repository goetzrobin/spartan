import { Directive } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnTextarea } from './brn-textarea';

@Directive({
	selector: 'textarea[brnTestTextarea]',
	hostDirectives: [BrnTextarea],
})
class TextareaFixture {}

const imports = [TextareaFixture];

describe('BrnTextarea, ng-primitives textarea-component (reusable component)', () => {
	it('generates an id on the underlying textarea [ngta-1]', async () => {
		await render(`<textarea brnTestTextarea></textarea>`, { imports });
		expect(screen.getByRole('textbox').id).toMatch(/^brn-field-control.*-\d+$/);
	});

	it('sets the disabled and data-disabled attributes when disabled [ngta-4]', async () => {
		await render(`<textarea brnTestTextarea disabled></textarea>`, { imports });
		const textarea = screen.getByRole('textbox');
		expect(textarea).toBeDisabled();
		expect(textarea).toHaveAttribute('data-disabled', '');
	});

	it('allows typing text [ngta-6]', async () => {
		const user = userEvent.setup();
		await render(`<textarea brnTestTextarea></textarea>`, { imports });
		const textarea = screen.getByRole('textbox');
		await user.click(textarea);
		await user.type(textarea, 'Hello World');
		expect(textarea).toHaveValue('Hello World');
	});
});
