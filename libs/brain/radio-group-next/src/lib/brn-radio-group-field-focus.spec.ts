import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnRadioGroupImports } from '../index';

const imports = [BrnFieldImports, BrnRadioGroupImports];

function failing(): string {
	return 'Pick another one.';
}

async function submitInvalid(radios: string): Promise<void> {
	await render(
		`<form brnForm>
			<div brnField [validate]="failing">
				<div brnRadioGroup name="choice" defaultValue="b">${radios}</div>
			</div>
			<button type="submit">Submit</button>
		</form>`,
		{ imports, componentProperties: { failing } },
	);
	fireEvent.click(screen.getByText('Submit'));
}

describe('a radio group whose field blocks the submit', () => {
	it('moves the focus to its checked radio', async () => {
		await submitInvalid(`<brn-radio value="a" /><brn-radio value="b" /><brn-radio value="c" />`);
		await expect.element(screen.getAllByRole('radio')[1]).toHaveFocus();
	});

	it('moves the focus to its first enabled radio when the checked one is disabled', async () => {
		await submitInvalid(`<brn-radio value="a" disabled /><brn-radio value="b" disabled /><brn-radio value="c" />`);
		await expect.element(screen.getAllByRole('radio')[2]).toHaveFocus();
	});
});
