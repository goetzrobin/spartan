import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

const imports = [...BrnFieldImports];

describe('BrnFieldDescription, Base UI FieldDescription', () => {
	it('should set aria-describedby on the control automatically [fld-34]', async () => {
		await render(
			`<div brnField>
				<input brnFieldControl />
				<p brnFieldDescription>Message</p>
			</div>`,
			{ imports },
		);
		expect(screen.getByText('Message').id).not.toBe('');
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', screen.getByText('Message').id);
	});

	it('should preserve user aria-describedby values on the control [fld-35]', async () => {
		await render(
			`<div brnField>
				<input brnFieldControl aria-describedby="external-description" />
				<p brnFieldDescription>Message</p>
			</div>`,
			{ imports },
		);
		expect(screen.getByRole('textbox').getAttribute('aria-describedby')).toBe(
			`external-description ${screen.getByText('Message').id}`,
		);
	});

	it('does not register an empty description id [fld-36]', async () => {
		await render(
			`<div brnField>
				<input brnFieldControl aria-describedby="external-description" />
				<p brnFieldDescription id="">Message</p>
			</div>`,
			{ imports },
		);
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'external-description');
	});

	it('reflects the disabled state from Field.Item [fld-37]', async () => {
		await render(
			`<div brnField>
				<div brnFieldItem disabled>
					<p brnFieldDescription data-testid="description">Message</p>
				</div>
			</div>`,
			{ imports },
		);
		expect(screen.getByTestId('description')).toHaveAttribute('data-disabled');
	});
});
