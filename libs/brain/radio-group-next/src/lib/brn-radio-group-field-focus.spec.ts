import { signal } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { itemAt } from '@spartan-ng/brain/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnRadioGroupImports } from '../index';

const imports = [...BrnFieldImports, ...BrnRadioGroupImports];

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
		await expect.element(itemAt(screen.getAllByRole('radio'), 1, 'screen.getAllByRole("radio")')).toHaveFocus();
	});

	it('moves the focus to its first enabled radio when the checked one is disabled', async () => {
		await submitInvalid(`<brn-radio value="a" disabled /><brn-radio value="b" disabled /><brn-radio value="c" />`);
		await expect.element(itemAt(screen.getAllByRole('radio'), 2, 'screen.getAllByRole("radio")')).toHaveFocus();
	});
});

describe('a field whose focused radio sits in an item', () => {
	it('loses the focus when the item becomes disabled', async () => {
		const disabled = signal(false);
		const { fixture } = await render(
			`<div brnField data-testid="field">
				<div brnRadioGroup>
					<div brnFieldItem [disabled]="disabled()"><brn-radio value="a" /></div>
					<brn-radio value="b" />
				</div>
			</div>`,
			{ imports, componentProperties: { disabled } },
		);
		itemAt(screen.getAllByRole('radio'), 0, 'screen.getAllByRole("radio")').focus();
		await fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
		disabled.set(true);
		await fixture.whenStable();
		expect(screen.getAllByRole('radio')[0]).toHaveAttribute('data-disabled');
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
	});
});
