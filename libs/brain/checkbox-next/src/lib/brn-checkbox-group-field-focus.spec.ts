import { signal } from '@angular/core';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { itemAt } from '@spartan-ng/brain/testing';
import { render, screen } from '@testing-library/angular';
import { BrnCheckboxImports } from '../index';

const imports = [...BrnFieldImports, ...BrnCheckboxImports];

async function focusedInGroup(template: string) {
	const off = signal(false);
	const value = signal<readonly string[]>([]);
	const { fixture } = await render(
		`<div brnField data-testid="field">
			<div brnCheckboxGroup [value]="value()" (valueChange)="value.set($event)">${template}</div>
		</div>`,
		{ imports, componentProperties: { off, value } },
	);
	const box = itemAt(screen.getAllByRole('checkbox'), 0, 'screen.getAllByRole("checkbox")');
	box.focus();
	await fixture.whenStable();
	expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
	const swallow = (event: Event) => event.stopImmediatePropagation();
	window.addEventListener('focusout', swallow, true);
	window.addEventListener('blur', swallow, true);
	off.set(true);
	await fixture.whenStable();
	window.removeEventListener('focusout', swallow, true);
	window.removeEventListener('blur', swallow, true);
	expect(box).toHaveAttribute('data-disabled');
}

describe('a field whose focused checkbox in a group becomes disabled, where no blur follows [cb-71]', () => {
	it('loses the focus when the item around the checkbox is disabled', async () => {
		await focusedInGroup(
			`<div brnFieldItem [disabled]="off()"><brn-checkbox value="a" /></div><brn-checkbox value="b" />`,
		);
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
	});

	it('loses the focus when the checkbox itself is disabled', async () => {
		await focusedInGroup(`<brn-checkbox value="a" [disabled]="off()" /><brn-checkbox value="b" />`);
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
	});

	it('keeps the focus when another checkbox is disabled', async () => {
		const off = signal(false);
		const { fixture } = await render(
			`<div brnField data-testid="field">
				<div brnCheckboxGroup [defaultValue]="[]">
					<brn-checkbox value="a" /><brn-checkbox value="b" [disabled]="off()" />
				</div>
			</div>`,
			{ imports, componentProperties: { off } },
		);
		itemAt(screen.getAllByRole('checkbox'), 0, 'screen.getAllByRole("checkbox")').focus();
		await fixture.whenStable();
		off.set(true);
		await fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-focused', '');
	});
});
