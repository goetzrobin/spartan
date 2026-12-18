import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { form, FormField, required } from '@angular/forms/signals';
import { axe } from '@spartan-ng/brain/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { userEvent as browserUserEvent } from 'vitest/browser';
import { BrnCheckboxImports } from '../index';

const imports = [...BrnCheckboxImports];

@Component({
	imports: [BrnCheckboxImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-checkbox required aria-label="checkbox" [formField]="form.checkbox" />
	`,
})
class SignalFormRequired {
	private readonly _model = signal({ checkbox: false });
	public readonly form = form(this._model, (schemaPath) => required(schemaPath.checkbox));
}

@Component({
	imports: [BrnCheckboxImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-checkbox required aria-label="checkbox" [formField]="form.checkbox" />
	`,
})
class SignalFormStaticRequired {
	private readonly _model = signal({ checkbox: false });
	public readonly form = form(this._model);
}

interface Options {
	readonly focus?: boolean;
	readonly focusVisible?: boolean;
	readonly disabled?: boolean;
}

const layouts = {
	ariaLabel: `<brn-checkbox id="checkboxId" name="checkboxName" data-testid="brnCheckBox" aria-label="checkbox" />`,
	insideLabel: `<label data-testid="label">Checkbox Inside Label<brn-checkbox id="checkboxId" data-testid="brnCheckBox" name="checkboxName" /></label>`,
	insideLabelDisabled: `<label data-testid="label">Checkbox Inside Label<brn-checkbox disabled id="checkboxId" data-testid="brnCheckBox" name="checkboxName" /></label>`,
	ariaLabelledby: `<label id="labelId" for="checkboxId" data-testid="label">Checkbox Outside Label with ariaLabelledBy</label>
		<brn-checkbox id="checkboxId" name="checkboxName" data-testid="brnCheckBox" aria-labelledby="labelId" />`,
	forAndId: `<label for="checkboxId" data-testid="label">Checkbox Outside Label with id</label>
		<brn-checkbox id="checkboxId" name="checkboxName" data-testid="brnCheckBox" />`,
	forAndIdDisabled: `<label for="checkboxId" data-testid="label">Checkbox Outside Label with id</label>
		<brn-checkbox disabled id="checkboxId" name="checkboxName" data-testid="brnCheckBox" />`,
} as const;

async function setup(layout: keyof typeof layouts) {
	const container = await render(layouts[layout], { imports });
	container.detectChanges();
	return {
		user: userEvent.setup(),
		container,
		checkbox: screen.getByRole('checkbox'),
		label: screen.queryByTestId('label'),
	};
}

function mark(element: HTMLElement, name: string, present: boolean): void {
	if (present) expect(element).toHaveAttribute(name, '');
	else expect(element).not.toHaveAttribute(name);
}

async function validate(checked: boolean, options: Options = {}): Promise<void> {
	const button = await screen.findByRole('checkbox');
	const host = await screen.findByTestId('brnCheckBox');
	expect(button).toHaveAttribute('role', 'checkbox');
	expect(button).toHaveAttribute('id', 'checkboxId');
	expect(button).not.toHaveAttribute('name');
	expect(button).toHaveAttribute('aria-checked', String(checked));
	expect(await axe(button)).toHaveNoViolations();
	expect(host).toHaveAttribute('id', 'checkboxId-checkbox');
	expect(host).not.toHaveAttribute('name');
	expect(host.querySelector('input[type="checkbox"]')).toHaveAttribute('name', 'checkboxName');
	for (const element of [host, button]) {
		mark(element, 'data-checked', checked);
		mark(element, 'data-unchecked', !checked);
		expect(element).not.toHaveAttribute('data-state');
		mark(element, 'data-disabled', options.disabled === true);
		mark(element, 'data-focused', options.focus === true);
		mark(element, 'data-focus-visible', options.focusVisible === true);
	}
	expect(await axe(host)).toHaveNoViolations();
}

async function clickToggles(target: HTMLElement): Promise<void> {
	await validate(false);
	await browserUserEvent.click(target);
	await validate(true, { focus: true });
	await browserUserEvent.click(target);
	await validate(false, { focus: true });
}

async function spaceToggles(): Promise<void> {
	const options = { focus: true, focusVisible: true };
	await validate(false);
	await browserUserEvent.keyboard('{Tab} ');
	await validate(true, options);
	await browserUserEvent.keyboard(' ');
	await validate(false, options);
	await browserUserEvent.keyboard(' ');
	await validate(true, options);
}

describe('BrnCheckbox, 1.x brn-checkbox.spec.ts', () => {
	describe('with aria-label', () => {
		it('unchecked by default [old-cb-8]', async () => {
			await setup('ariaLabel');
			await validate(false);
			expect(screen.getByLabelText('checkbox')).toBe(screen.getByRole('checkbox'));
		});

		it('auto-generates an id when the id is null so a label can target the button [old-cb-10]', async () => {
			await render(`<brn-checkbox aria-label="checkbox" [id]="null" />`, { imports });
			const button = screen.getByRole('checkbox');
			expect(button.id).toMatch(/^brn-checkbox/);
			expect(button.closest('brn-checkbox')).toHaveAttribute('id', `${button.id}-checkbox`);
		});

		it('exposes required and invalid state on the checkbox button [old-cb-11]', async () => {
			const view = await render(SignalFormRequired);
			view.fixture.componentInstance.form.checkbox().markAsTouched();
			view.detectChanges();
			const button = screen.getByRole('checkbox');
			const host = button.closest('brn-checkbox');
			expect(button).toHaveAttribute('aria-required', 'true');
			expect(button).toHaveAttribute('aria-invalid', 'true');
			expect(button).toHaveAttribute('data-invalid', '');
			expect(host).not.toHaveAttribute('aria-required');
			expect(host).not.toHaveAttribute('aria-invalid');
			expect(host).toHaveAttribute('data-matches-spartan-invalid', 'true');
		});

		it('preserves static required when the form field has no required validator [old-cb-12, ng-cb-3]', async () => {
			await render(SignalFormStaticRequired);
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-required', 'true');
		});

		it('mouse click on element toggles [old-cb-13]', async () => {
			const { checkbox } = await setup('ariaLabel');
			await clickToggles(checkbox);
		});

		it('focus with tab and space toggles [old-cb-15]', async () => {
			await setup('ariaLabel');
			await spaceToggles();
		});

		it('does not emit touched after destruction while blur handling is deferred [old-cb-16, ng-cb-4]', async () => {
			const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
			try {
				const { container, checkbox } = await setup('ariaLabel');
				checkbox.focus();
				checkbox.blur();
				container.fixture.destroy();
				await Promise.resolve();
				expect(consoleWarn).not.toHaveBeenCalledWith(expect.stringContaining('NG0953'));
			} finally {
				consoleWarn.mockRestore();
			}
		});
	});

	describe('inside <label>', () => {
		it('unchecked by default [old-cb-17]', async () => {
			await setup('insideLabel');
			await validate(false);
			expect(screen.getByLabelText(/checkbox inside label/i)).toBe(screen.getByRole('checkbox'));
		});

		it('mouse click on element toggles [old-cb-18]', async () => {
			const { label } = await setup('insideLabel');
			await clickToggles(label as HTMLElement);
		});

		it('focus with tab and space toggles [old-cb-20]', async () => {
			await setup('insideLabel');
			await spaceToggles();
		});

		it('disabled [old-cb-21]', async () => {
			const { user, label } = await setup('insideLabelDisabled');
			const options = { disabled: true };
			await user.keyboard('[Tab][Space]');
			await validate(false, options);
			await user.keyboard('[Space]');
			await validate(false, options);
			expect(label).toHaveAttribute('data-disabled', 'true');
		});
	});

	describe('outside <label> with aria-labelledby', () => {
		it('unchecked by default [old-cb-22, ng-cb-6]', async () => {
			await setup('ariaLabelledby');
			await validate(false);
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-labelledby', 'labelId');
		});

		it('mouse click on element toggles [old-cb-23]', async () => {
			const { label } = await setup('ariaLabelledby');
			await clickToggles(label as HTMLElement);
		});

		it('focus with tab and space toggles [old-cb-25]', async () => {
			await setup('ariaLabelledby');
			await spaceToggles();
		});
	});

	describe('outside <label> with for and id', () => {
		it('unchecked by default [old-cb-26]', async () => {
			await setup('forAndId');
			await validate(false);
		});

		it('mouse click on element toggles [old-cb-27]', async () => {
			const { label } = await setup('forAndId');
			await clickToggles(label as HTMLElement);
		});

		it('focus with tab and space toggles [old-cb-29]', async () => {
			const { label } = await setup('forAndId');
			await spaceToggles();
			expect(label).toHaveAttribute('data-disabled', 'false');
		});

		it('sets data-disabled to the label toggles do not change anything [old-cb-30, ng-cb-5]', async () => {
			const { user, label } = await setup('forAndIdDisabled');
			const options = { disabled: true };
			await validate(false, options);
			await user.keyboard('[Tab][Space]');
			await validate(false, options);
			await user.click(label as HTMLElement);
			await validate(false, options);
			expect(label).toHaveAttribute('data-disabled', 'true');
		});
	});
});

describe('BrnCheckbox, 1.x brn-checkbox-ng-model.spec.ts', () => {
	it('should set input as default correctly and click should toggle then [old-cb-5]', async () => {
		const user = userEvent.setup();
		const view = await render(`<brn-checkbox [(ngModel)]="value" />`, {
			imports: [...BrnCheckboxImports, FormsModule],
			componentProperties: { value: true },
		});
		await view.fixture.whenStable();
		view.detectChanges();
		const checkbox = screen.getByRole('checkbox');
		expect(checkbox).toHaveAttribute('aria-checked', 'true');
		await user.click(checkbox);
		await view.fixture.whenStable();
		expect(checkbox).toHaveAttribute('aria-checked', 'false');
		expect(view.fixture.componentInstance.value).toBe(false);
	});

	it('should do nothing when disabled [old-cb-7]', async () => {
		const user = userEvent.setup();
		const view = await render(`<brn-checkbox disabled [(ngModel)]="value" />`, {
			imports: [...BrnCheckboxImports, FormsModule],
			componentProperties: { value: false },
		});
		await view.fixture.whenStable();
		const checkbox = screen.getByRole('checkbox');
		await user.click(checkbox);
		await view.fixture.whenStable();
		expect(checkbox).toHaveAttribute('aria-checked', 'false');
		expect(view.fixture.componentInstance.value).toBe(false);
	});
});
