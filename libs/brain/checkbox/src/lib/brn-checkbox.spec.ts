import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { BrnField, BrnFieldA11yService } from '@spartan-ng/brain/field';
import { axe } from '@spartan-ng/brain/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCheckbox } from './brn-checkbox';

@Component({
	selector: 'brn-checkbox-signal-form',
	imports: [BrnCheckbox, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-checkbox required aria-label="checkbox" [formField]="form.checkbox" />
	`,
})
class BrnCheckboxSignalFormSpec {
	private readonly _model = signal({ checkbox: false });
	public readonly form = form(this._model, (schemaPath) => required(schemaPath.checkbox));
}

@Component({
	selector: 'brn-checkbox-static-required-signal-form',
	imports: [BrnCheckbox, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-checkbox required aria-label="checkbox" [formField]="form.checkbox" />
	`,
})
class BrnCheckboxStaticRequiredSignalFormSpec {
	private readonly _model = signal({ checkbox: false });
	public readonly form = form(this._model);
}

describe('BrnCheckboxComponent', () => {
	const setup = async () => {
		const container = await render(
			`
			<brn-checkbox id='checkboxId' name='checkboxName' data-testid='brnCheckBox' aria-label='checkbox'/>
			`,
			{
				imports: [BrnCheckbox],
			},
		);
		container.detectChanges();

		return {
			user: userEvent.setup(),
			container,
			checkboxElement: screen.getByLabelText('checkbox'),
		};
	};

	const setupInsideLabel = async () => {
		const container = await render(
			`
			<label data-testid='label'>
			  Checkbox Inside Label
				<brn-checkbox id='checkboxId' data-testid='brnCheckBox' name='checkboxName'/>
      </label>
			`,
			{
				imports: [BrnCheckbox],
			},
		);
		container.detectChanges();

		return {
			user: userEvent.setup(),
			container,
			checkboxElement: screen.getByLabelText(/checkbox inside label/i),
			labelElement: screen.getByText(/checkbox inside label/i),
		};
	};
	const setupInsideLabelDisabled = async () => {
		const container = await render(
			`
			<label data-testid='label'>
			  Checkbox Inside Label
				<brn-checkbox disabled id='checkboxId' data-testid='brnCheckBox' name='checkboxName'/>
      </label>
			`,
			{
				imports: [BrnCheckbox],
			},
		);
		container.detectChanges();

		return {
			user: userEvent.setup(),
			container,
			checkboxElement: screen.getByLabelText(/checkbox inside label/i),
			labelElement: screen.getByText(/checkbox inside label/i),
		};
	};

	const setupOutsideLabelWithAriaLabelledBy = async () => {
		const container = await render(
			`
			<!-- need for because arialabelledby only provides accessible name -->
      <label id='labelId' for='checkboxId' data-testid='label'>
        Checkbox Outside Label with ariaLabelledBy
      </label>
      <brn-checkbox id='checkboxId' name='checkboxName' data-testid='brnCheckBox' aria-labelledby='labelId'/>
			`,
			{
				imports: [BrnCheckbox],
			},
		);
		container.detectChanges();

		return {
			user: userEvent.setup(),
			container,
			checkboxElement: screen.getByLabelText(/checkbox outside label with arialabelledby/i),
			labelElement: screen.getByText(/checkbox outside label with arialabelledby/i),
		};
	};

	const setupOutsideLabelWithForAndId = async () => {
		const container = await render(
			`
      <label for='checkboxId' data-testid='label'>
        Checkbox Outside Label with id
      </label>
      <brn-checkbox id='checkboxId' name='checkboxName' data-testid='brnCheckBox'/>
      `,
			{
				imports: [BrnCheckbox],
			},
		);
		container.detectChanges();

		return {
			user: userEvent.setup(),
			container,
			checkboxElement: screen.getByLabelText(/checkbox outside label with id/i),
			labelElement: screen.getByText(/checkbox outside label with id/i),
		};
	};
	const setupOutsideLabelWithForAndIdDisabled = async () => {
		const container = await render(
			`
      <label for='checkboxId' data-testid='label'>
        Checkbox Outside Label with id
      </label>
      <brn-checkbox disabled id='checkboxId' name='checkboxName' data-testid='brnCheckBox'/>
      `,
			{
				imports: [BrnCheckbox],
			},
		);
		container.detectChanges();

		return {
			user: userEvent.setup(),
			container,
			checkboxElement: screen.getByLabelText(/checkbox outside label with id/i),
			labelElement: screen.getByText(/checkbox outside label with id/i),
		};
	};

	type Options = Partial<{ focus: boolean; focusVisible: boolean; disabled: boolean }>;

	const validateAttributes = async (
		buttonElement: HTMLElement,
		wrapperElement: HTMLElement,
		shouldBeChecked: boolean,
		opts?: Options,
	) => {
		expect(buttonElement).toBeInTheDocument();
		expect(buttonElement).toHaveAttribute('role', 'checkbox');
		expect(buttonElement).toHaveAttribute('id', 'checkboxId');
		expect(buttonElement).toHaveAttribute('name', 'checkboxName');
		expect(buttonElement).toHaveAttribute('aria-checked', shouldBeChecked + '');
		expect(await axe(buttonElement)).toHaveNoViolations();

		expect(wrapperElement).toHaveAttribute('id', 'checkboxId-checkbox');
		expect(wrapperElement).toHaveAttribute('name', 'checkboxName-checkbox');
		expect(wrapperElement).toHaveAttribute('data-state', shouldBeChecked ? 'checked' : 'unchecked');
		expect(wrapperElement).toHaveAttribute('data-disabled', `${!!opts?.disabled}`);
		expect(wrapperElement).toHaveAttribute('data-focus', `${!!opts?.focus}`);
		expect(wrapperElement).toHaveAttribute('data-focus-visible', `${!!opts?.focusVisible}`);
		expect(await axe(wrapperElement)).toHaveNoViolations();
	};
	const validateCheckboxOn = async (opts?: Options) => {
		const buttonElement = await screen.findByRole('checkbox');
		const wrapperElement = await screen.findByTestId('brnCheckBox');

		await validateAttributes(buttonElement, wrapperElement, true, opts);
	};
	const validateCheckboxOff = async (opts?: Options) => {
		const buttonElement = await screen.findByRole('checkbox');
		const wrapperElement = await screen.findByTestId('brnCheckBox');

		await validateAttributes(buttonElement, wrapperElement, false, opts);
	};

	describe('with aria-label', () => {
		it('unchecked by default [ngcb-1, cb-27, ngcb-15]', async () => {
			await setup();
			await validateCheckboxOff();
		});

		it('merges consumer and Field descriptions on the checkbox button [cb-83]', async () => {
			const view = await render(
				`
					<div brnField>
						<brn-checkbox aria-label="checkbox" aria-describedby="consumer-hint field-hint" />
						<p id="consumer-hint">Consumer hint</p>
						<p id="field-hint">Field hint</p>
						<p id="field-error">Field error</p>
					</div>
				`,
				{ imports: [BrnField, BrnCheckbox] },
			);
			const a11y = view.fixture.debugElement.query(By.directive(BrnField)).injector.get(BrnFieldA11yService);
			a11y.registerDescription('field-hint');
			a11y.registerError('field-error');
			view.detectChanges();

			const button = screen.getByRole('checkbox');
			expect(button).toHaveAttribute('aria-describedby', 'consumer-hint field-hint field-error');
			expect(button.closest('brn-checkbox')).not.toHaveAttribute('aria-describedby');

			a11y.unregisterError('field-error');
			view.detectChanges();
			expect(button).toHaveAttribute('aria-describedby', 'consumer-hint field-hint');
		});

		it('auto-generates an id when the id is null so a label can target the button', async () => {
			await render(`<brn-checkbox aria-label="checkbox" [id]="null" />`, { imports: [BrnCheckbox] });

			const button = screen.getByRole('checkbox');
			expect(button).toHaveAttribute('id');
			expect(button.closest('brn-checkbox')).toHaveAttribute('id');
		});

		it('exposes required and invalid state on the checkbox button [cb-2, ngcb-49]', async () => {
			const view = await render(BrnCheckboxSignalFormSpec);
			view.fixture.componentInstance.form.checkbox().markAsTouched();
			view.detectChanges();

			const checkboxElement = screen.getByRole('checkbox');
			const hostElement = screen.getByLabelText('checkbox').closest('brn-checkbox');

			expect(checkboxElement).toHaveAttribute('aria-required', 'true');
			expect(checkboxElement).toHaveAttribute('aria-invalid', 'true');
			expect(hostElement).not.toHaveAttribute('aria-required');
			expect(hostElement).not.toHaveAttribute('aria-invalid');
		});

		it('preserves static required when the form field has no required validator [ngcb-25, ng-cb-3]', async () => {
			await render(BrnCheckboxStaticRequiredSignalFormSpec);

			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-required', 'true');
		});

		it('mouse click on element toggles [cb-10, cb-35, cb-69, ngcb-3]', async () => {
			const { user, checkboxElement } = await setup();
			await validateCheckboxOff();
			await user.click(checkboxElement);
			await validateCheckboxOn({ focus: true });
			await user.click(checkboxElement);
			await validateCheckboxOff({ focus: true });
		});
		it('focus with tab and enter toggles [ngcb-16]', async () => {
			const { user } = await setup();
			const options = { focus: true, focusVisible: true };
			await validateCheckboxOff();
			await user.keyboard('[Tab][Enter]');
			await validateCheckboxOn(options);
			await user.keyboard('[Enter]');
			await validateCheckboxOff(options);
			await user.keyboard('[Enter]');
			await validateCheckboxOn(options);
		});
		it('focus with tab and space toggles [cb-17, ngcb-2, ngcb-4]', async () => {
			const { user } = await setup();
			const options = { focus: true, focusVisible: true };
			await validateCheckboxOff();
			await user.keyboard('[Tab][Space]');
			await validateCheckboxOn(options);
			await user.keyboard('[Space]');
			await validateCheckboxOff(options);
			await user.keyboard('[Space]');
			await validateCheckboxOn(options);
		});
		it('does not emit touched after destruction while blur handling is deferred [ng-cb-4]', async () => {
			const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

			try {
				const { container, checkboxElement } = await setup();

				checkboxElement.focus();
				checkboxElement.blur();
				container.fixture.destroy();
				await Promise.resolve();

				expect(consoleWarn).not.toHaveBeenCalledWith(expect.stringContaining('NG0953'));
			} finally {
				consoleWarn.mockRestore();
			}
		});
	});

	describe('inside <label>', () => {
		it('unchecked by default [ngcb-18]', async () => {
			await setupInsideLabel();
			await validateCheckboxOff();
		});
		it('mouse click on element toggles [cb-37, ngcb-19]', async () => {
			const { user, labelElement } = await setupInsideLabel();
			await validateCheckboxOff();
			await user.click(labelElement);
			await validateCheckboxOn({ focus: true });
			await user.click(labelElement);
			await validateCheckboxOff({ focus: true });
		});
		it('focus with tab and enter toggles', async () => {
			const { user } = await setupInsideLabel();
			const options = { focus: true, focusVisible: true };
			await validateCheckboxOff();
			await user.keyboard('[Tab][Enter]');
			await validateCheckboxOn(options);
			await user.keyboard('[Enter]');
			await validateCheckboxOff(options);
			await user.keyboard('[Enter]');
			await validateCheckboxOn(options);
		});
		it('focus with tab and space toggles', async () => {
			const { user } = await setupInsideLabel();
			const options = { focus: true, focusVisible: true };
			await validateCheckboxOff();
			await user.keyboard('[Tab][Space]');
			await validateCheckboxOn(options);
			await user.keyboard('[Space]');
			await validateCheckboxOff(options);
			await user.keyboard('[Space]');
			await validateCheckboxOn(options);
		});
		it('disabled [cb-70, ngcb-17, ngcb-23, ngcb-41]', async () => {
			const { user } = await setupInsideLabelDisabled();
			// await validateCheckboxOff({ focus: false, focusVisible: false, disabled: true });
			const options = { focus: false, focusVisible: false, disabled: true };
			await user.keyboard('[Tab][Space]');
			await validateCheckboxOff(options);
			await user.keyboard('[Space]');
			await validateCheckboxOff(options);
			await user.keyboard('[Space]');
			await validateCheckboxOff(options);
			const label = await screen.findByTestId('label');
			expect(label).toHaveAttribute('data-disabled', 'true');
		});
	});

	describe('outside <label> with aria-labelledby', () => {
		it('unchecked by default [ng-cb-6]', async () => {
			await setupOutsideLabelWithAriaLabelledBy();
			await validateCheckboxOff();
		});
		it('mouse click on element toggles [ngcb-21]', async () => {
			const { user, labelElement } = await setupOutsideLabelWithAriaLabelledBy();
			await validateCheckboxOff();
			await user.click(labelElement);
			await validateCheckboxOn({ focus: true });
			await user.click(labelElement);
			await validateCheckboxOff({ focus: true });
		});
		it('focus with tab and enter toggles', async () => {
			const { user } = await setupOutsideLabelWithAriaLabelledBy();
			const options = { focus: true, focusVisible: true };
			await validateCheckboxOff();
			await user.keyboard('[Tab][Enter]');
			await validateCheckboxOn(options);
			await user.keyboard('[Enter]');
			await validateCheckboxOff(options);
			await user.keyboard('[Enter]');
			await validateCheckboxOn(options);
		});
		it('focus with tab and space toggles [ngcb-28]', async () => {
			const { user } = await setupOutsideLabelWithAriaLabelledBy();
			const options = { focus: true, focusVisible: true };
			await validateCheckboxOff();
			await user.keyboard('[Tab][Space]');
			await validateCheckboxOn(options);
			await user.keyboard('[Space]');
			await validateCheckboxOff(options);
			await user.keyboard('[Space]');
			await validateCheckboxOn(options);
		});
	});

	describe('outside <label> with for and id', () => {
		it('unchecked by default [cb-39, ngcb-35]', async () => {
			await setupOutsideLabelWithForAndId();
			await validateCheckboxOff();
		});
		it('mouse click on element toggles [cb-38]', async () => {
			const { user, labelElement } = await setupOutsideLabelWithForAndId();
			await validateCheckboxOff();
			await user.click(labelElement);
			await validateCheckboxOn({ focus: true });
			await user.click(labelElement);
			await validateCheckboxOff({ focus: true });
		});
		it('focus with tab and enter toggles', async () => {
			const { user } = await setupOutsideLabelWithForAndId();
			const options = { focus: true, focusVisible: true };
			await validateCheckboxOff();
			await user.keyboard('[Tab][Enter]');
			await validateCheckboxOn(options);
			await user.keyboard('[Enter]');
			await validateCheckboxOff(options);
			await user.keyboard('[Enter]');
			await validateCheckboxOn(options);
		});
		it('focus with tab and space toggles', async () => {
			const { user } = await setupOutsideLabelWithForAndId();
			const options = { focus: true, focusVisible: true };
			await validateCheckboxOff();
			await user.keyboard('[Tab][Space]');
			await validateCheckboxOn(options);
			await user.keyboard('[Space]');
			await validateCheckboxOff(options);
			await user.keyboard('[Space]');
			await validateCheckboxOn(options);
			const label = await screen.findByTestId('label');
			expect(label).toHaveAttribute('data-disabled', 'false');
		});
		it('sets data-disabled to the label toggles do not change anything [ngcb-5, ngcb-29, ng-cb-5]', async () => {
			const { user } = await setupOutsideLabelWithForAndIdDisabled();
			const options = { focus: false, focusVisible: false, disabled: true };
			await validateCheckboxOff(options);
			await user.keyboard('[Tab][Space]');
			await validateCheckboxOff(options);
			await user.keyboard('[Space]');
			await validateCheckboxOff(options);
			await user.keyboard('[Space]');
			await validateCheckboxOff(options);
			const label = await screen.findByTestId('label');
			expect(label).toHaveAttribute('data-disabled', 'true');
		});
	});
});
