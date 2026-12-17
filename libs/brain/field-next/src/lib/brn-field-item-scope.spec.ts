import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

const TEMPLATE = `<form brnForm [errors]="{ email: 'Taken' }">
	<div brnField name="email">
		<div brnFieldItem [disabled]="disabled">
			<input brnFieldControl aria-label="Email" />
			<div brnFieldError data-testid="error"></div>
		</div>
	</div>
</form>`;

describe('an error inside a field item', () => {
	it('is hidden and left out of aria-describedby while its item is disabled', async () => {
		await render(TEMPLATE, { imports: [...BrnFieldImports], componentProperties: { disabled: true } });
		const error = screen.getByTestId('error');
		expect(error).toHaveAttribute('hidden');
		expect(screen.getByLabelText('Email').getAttribute('aria-describedby') ?? '').not.toContain(error.id);
	});

	it('is shown and described once the item is enabled', async () => {
		await render(TEMPLATE, { imports: [...BrnFieldImports], componentProperties: { disabled: false } });
		const error = screen.getByTestId('error');
		expect(error).not.toHaveAttribute('hidden');
		expect(screen.getByLabelText('Email')).toHaveAttribute('aria-describedby', error.id);
	});
});
