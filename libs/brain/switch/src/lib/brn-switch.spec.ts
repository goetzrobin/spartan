import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { BrnField, BrnFieldA11yService } from '@spartan-ng/brain/field';
import { axe } from '@spartan-ng/brain/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnSwitch } from './brn-switch';
import { BrnSwitchThumb } from './brn-switch-thumb';

@Component({
	selector: 'brn-switch-signal-form',
	imports: [BrnSwitch, BrnSwitchThumb, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-switch required aria-label="switch" [formField]="form.switch"><brn-switch-thumb /></brn-switch>
	`,
})
class BrnSwitchSignalFormSpec {
	private readonly _model = signal({ switch: false });
	public readonly form = form(this._model, (schemaPath) => required(schemaPath.switch));
}

@Component({
	selector: 'brn-switch-static-required-signal-form',
	imports: [BrnSwitch, BrnSwitchThumb, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-switch required aria-label="switch" [formField]="form.switch"><brn-switch-thumb /></brn-switch>
	`,
})
class BrnSwitchStaticRequiredSignalFormSpec {
	private readonly _model = signal({ switch: false });
	public readonly form = form(this._model);
}

describe('BrnSwitchComponent', () => {
	const setup = async () => {
		const container = await render(
			`
			<brn-switch id='switchId' name='switchName' data-testid='brnSwitch' aria-label='switch'>
			  <brn-switch-thumb />
      </brn-switch>
			`,
			{
				imports: [BrnSwitch, BrnSwitchThumb],
			},
		);
		container.detectChanges();

		return {
			user: userEvent.setup(),
			container,
			containerElement: screen.getByLabelText('switch'),
		};
	};

	const setupInsideLabel = async () => {
		const container = await render(
			`
			<label>
			  Switch Inside Label
			  <brn-switch id='switchId' data-testid='brnSwitch' name='switchName'>
			    <brn-switch-thumb />
				</brn-switch>
      </label>
    `,
			{
				imports: [BrnSwitch, BrnSwitchThumb],
			},
		);
		container.detectChanges();

		return {
			user: userEvent.setup(),
			container,
			containerElement: screen.getByLabelText(/switch inside label/i),
			labelElement: screen.getByText(/switch inside label/i),
		};
	};

	const setupOutsideLabelWithAriaLabelledBy = async () => {
		const container = await render(
			`
			<!-- need for because arialabelledby only provides accessible name -->
			<label id='labelId' for='switchId'>
			  Switch Outside Label with ariaLabelledBy
			</label>
			<brn-switch id='switchId' name='switchName' data-testid='brnSwitch' aria-labelledby='labelId'>
		    <brn-switch-thumb />
			</brn-switch>
    `,
			{
				imports: [BrnSwitch, BrnSwitchThumb],
			},
		);
		container.detectChanges();

		return {
			user: userEvent.setup(),
			container,
			containerElement: screen.getByLabelText(/switch outside label with arialabelledby/i),
			labelElement: screen.getByText(/switch outside label with arialabelledby/i),
		};
	};

	const setupOutsideLabelWithForAndId = async () => {
		const container = await render(
			`
			<label for='switchId'>
			  Switch Outside Label with id
			</label>
			<brn-switch id='switchId' name='switchName' data-testid='brnSwitch'>
			  <brn-switch-thumb />
      </brn-switch>
    `,
			{
				imports: [BrnSwitch, BrnSwitchThumb],
			},
		);
		container.detectChanges();

		return {
			user: userEvent.setup(),
			container,
			containerElement: screen.getByLabelText(/switch outside label with id/i),
			labelElement: screen.getByText(/switch outside label with id/i),
		};
	};

	type Options = Partial<{ focus: boolean; focusVisible: boolean; disabled: boolean }>;

	const validateAttributes = async (
		switchElement: HTMLElement,
		containerElement: HTMLElement,
		shouldBeChecked: boolean,
		opts?: Options,
	) => {
		expect(switchElement).toBeInTheDocument();
		expect(switchElement).toHaveAttribute('type', 'button');
		expect(switchElement).toHaveAttribute('id', 'switchId');
		expect(switchElement).toHaveAttribute('name', 'switchName');
		expect(await axe(switchElement)).toHaveNoViolations();

		expect(containerElement).toHaveAttribute('id', 'switchId-switch');
		expect(containerElement).toHaveAttribute('name', 'switchName-switch');
		expect(containerElement).toHaveAttribute('data-state', shouldBeChecked ? 'checked' : 'unchecked');
		expect(containerElement).toHaveAttribute('data-disabled', `${!!opts?.disabled}`);
		expect(containerElement).toHaveAttribute('data-focus', `${!!opts?.focus}`);
		expect(containerElement).toHaveAttribute('data-focus-visible', `${!!opts?.focusVisible}`);
		expect(await axe(containerElement)).toHaveNoViolations();
	};
	const validateSwitchOn = async (opts?: Options) => {
		const switchElement = await screen.findByRole('switch');
		const containerElement = await screen.findByTestId('brnSwitch');

		await validateAttributes(switchElement, containerElement, true, opts);
	};
	const validateSwitchOff = async (opts?: Options) => {
		const switchElement = await screen.findByRole('switch');
		const containerElement = await screen.findByTestId('brnSwitch');

		await validateAttributes(switchElement, containerElement, false, opts);
	};

	describe('with aria-label', () => {
		it('unchecked by default [ngsw-14]', async () => {
			await setup();
			await validateSwitchOff();
		});

		it('merges consumer and Field descriptions on the switch button [sw-68]', async () => {
			const view = await render(
				`
					<div brnField>
						<brn-switch aria-label="switch" aria-describedby="consumer-hint field-hint" />
						<p id="consumer-hint">Consumer hint</p>
						<p id="field-hint">Field hint</p>
						<p id="field-error">Field error</p>
					</div>
				`,
				{ imports: [BrnField, BrnSwitch] },
			);
			const a11y = view.fixture.debugElement.query(By.directive(BrnField)).injector.get(BrnFieldA11yService);
			a11y.registerDescription('field-hint');
			a11y.registerError('field-error');
			view.detectChanges();

			const button = screen.getByRole('switch');
			expect(button).toHaveAttribute('aria-describedby', 'consumer-hint field-hint field-error');
			expect(button.closest('brn-switch')).not.toHaveAttribute('aria-describedby');

			a11y.unregisterError('field-error');
			view.detectChanges();
			expect(button).toHaveAttribute('aria-describedby', 'consumer-hint field-hint');
		});

		it('auto-generates an id when the id is null so a label can target the button [ngsw-13]', async () => {
			await render(`<brn-switch aria-label="switch" [id]="null" />`, { imports: [BrnSwitch] });

			const button = screen.getByRole('switch');
			expect(button).toHaveAttribute('id');
			expect(button.closest('brn-switch')).toHaveAttribute('id');
		});

		it('exposes required and invalid state on the switch button [sw-27, ngsw-47]', async () => {
			const view = await render(BrnSwitchSignalFormSpec);
			view.fixture.componentInstance.form.switch().markAsTouched();
			view.detectChanges();

			const switchElement = screen.getByRole('switch');
			const hostElement = screen.getByLabelText('switch').closest('brn-switch');

			expect(switchElement).toHaveAttribute('aria-required', 'true');
			expect(switchElement).toHaveAttribute('aria-invalid', 'true');
			expect(hostElement).not.toHaveAttribute('aria-required');
			expect(hostElement).not.toHaveAttribute('aria-invalid');
		});

		it('preserves static required when the form field has no required validator [ngsw-19, ng-sw-1]', async () => {
			await render(BrnSwitchStaticRequiredSignalFormSpec);

			expect(screen.getByRole('switch')).toHaveAttribute('aria-required', 'true');
		});

		it('mouse click on element toggles [sw-3, sw-55]', async () => {
			const { user, containerElement } = await setup();
			await validateSwitchOff();
			await user.click(containerElement);
			await validateSwitchOn({ focus: true });
			await user.click(containerElement);
			await validateSwitchOff({ focus: true });
		});
		it('focus with tab and enter toggles [sw-7]', async () => {
			const { user } = await setup();
			const options = { focus: true, focusVisible: true };
			await validateSwitchOff();
			await user.keyboard('[Tab][Enter]');
			await validateSwitchOn(options);
			await user.keyboard('[Enter]');
			await validateSwitchOff(options);
			await user.keyboard('[Enter]');
			await validateSwitchOn(options);
		});
		it('focus with tab and space toggles [sw-7]', async () => {
			const { user } = await setup();
			const options = { focus: true, focusVisible: true };
			await validateSwitchOff();
			await user.keyboard('[Tab][Space]');
			await validateSwitchOn(options);
			await user.keyboard('[Space]');
			await validateSwitchOff(options);
			await user.keyboard('[Space]');
			await validateSwitchOn(options);
		});
	});

	describe('inside <label>', () => {
		it('unchecked by default', async () => {
			await setupInsideLabel();
			await validateSwitchOff();
		});
		it('mouse click on element toggles [sw-34]', async () => {
			const { user, labelElement } = await setupInsideLabel();
			await validateSwitchOff();
			await user.click(labelElement);
			await validateSwitchOn({ focus: true });
			await user.click(labelElement);
			await validateSwitchOff({ focus: true });
		});
		it('focus with tab and enter toggles [ngsw-25]', async () => {
			const { user } = await setupInsideLabel();
			const options = { focus: true, focusVisible: true };
			await validateSwitchOff();
			await user.keyboard('[Tab][Enter]');
			await validateSwitchOn(options);
			await user.keyboard('[Enter]');
			await validateSwitchOff(options);
			await user.keyboard('[Enter]');
			await validateSwitchOn(options);
		});
		it('focus with tab and space toggles [ngsw-24]', async () => {
			const { user } = await setupInsideLabel();
			const options = { focus: true, focusVisible: true };
			await validateSwitchOff();
			await user.keyboard('[Tab][Space]');
			await validateSwitchOn(options);
			await user.keyboard('[Space]');
			await validateSwitchOff(options);
			await user.keyboard('[Space]');
			await validateSwitchOn(options);
		});
	});

	describe('outside <label> with aria-labelledby', () => {
		it('unchecked by default [ng-sw-5]', async () => {
			await setupOutsideLabelWithAriaLabelledBy();
			await validateSwitchOff();
		});
		it('mouse click on element toggles', async () => {
			const { user, labelElement } = await setupOutsideLabelWithAriaLabelledBy();
			await validateSwitchOff();
			await user.click(labelElement);
			await validateSwitchOn({ focus: true });
			await user.click(labelElement);
			await validateSwitchOff({ focus: true });
		});
		it('focus with tab and enter toggles', async () => {
			const { user } = await setupOutsideLabelWithAriaLabelledBy();
			const options = { focus: true, focusVisible: true };
			await validateSwitchOff();
			await user.keyboard('[Tab][Enter]');
			await validateSwitchOn(options);
			await user.keyboard('[Enter]');
			await validateSwitchOff(options);
			await user.keyboard('[Enter]');
			await validateSwitchOn(options);
		});
		it('focus with tab and space toggles', async () => {
			const { user } = await setupOutsideLabelWithAriaLabelledBy();
			const options = { focus: true, focusVisible: true };
			await validateSwitchOff();
			await user.keyboard('[Tab][Space]');
			await validateSwitchOn(options);
			await user.keyboard('[Space]');
			await validateSwitchOff(options);
			await user.keyboard('[Space]');
			await validateSwitchOn(options);
		});
	});

	describe('outside <label> with for and id', () => {
		it('unchecked by default [sw-36]', async () => {
			await setupOutsideLabelWithForAndId();
			await validateSwitchOff();
		});
		it('mouse click on element toggles [sw-35]', async () => {
			const { user, labelElement } = await setupOutsideLabelWithForAndId();
			await validateSwitchOff();
			await user.click(labelElement);
			await validateSwitchOn({ focus: true });
			await user.click(labelElement);
			await validateSwitchOff({ focus: true });
		});
		it('focus with tab and enter toggles', async () => {
			const { user } = await setupOutsideLabelWithForAndId();
			const options = { focus: true, focusVisible: true };
			await validateSwitchOff();
			await user.keyboard('[Tab][Enter]');
			await validateSwitchOn(options);
			await user.keyboard('[Enter]');
			await validateSwitchOff(options);
			await user.keyboard('[Enter]');
			await validateSwitchOn(options);
		});
		it('focus with tab and space toggles', async () => {
			const { user } = await setupOutsideLabelWithForAndId();
			const options = { focus: true, focusVisible: true };
			await validateSwitchOff();
			await user.keyboard('[Tab][Space]');
			await validateSwitchOn(options);
			await user.keyboard('[Space]');
			await validateSwitchOff(options);
			await user.keyboard('[Space]');
			await validateSwitchOn(options);
		});
	});

	describe('size', () => {
		const renderWithSize = async (size?: string) => {
			const view = await render(
				`<brn-switch ${size ? `size='${size}'` : ''} aria-label='switch'><brn-switch-thumb /></brn-switch>`,
				{ imports: [BrnSwitch, BrnSwitchThumb] },
			);
			view.detectChanges();
			return view;
		};

		it('defaults data-size to "default" on the button [ng-sw-2]', async () => {
			await renderWithSize();
			expect(screen.getByRole('switch')).toHaveAttribute('data-size', 'default');
		});

		it('reflects the size input on the button [ng-sw-2]', async () => {
			await renderWithSize('sm');
			expect(screen.getByRole('switch')).toHaveAttribute('data-size', 'sm');
		});
	});

	describe('thumb data-state', () => {
		const renderThumb = async (checked: boolean) => {
			const view = await render(
				`<brn-switch [checked]='${checked}' aria-label='switch'><brn-switch-thumb data-testid='thumb' /></brn-switch>`,
				{ imports: [BrnSwitch, BrnSwitchThumb] },
			);
			view.detectChanges();
			return view;
		};

		it('is unchecked by default', async () => {
			await renderThumb(false);
			expect(screen.getByTestId('thumb')).toHaveAttribute('data-state', 'unchecked');
		});

		it('reflects the checked state [sw-30, ngsw-3, ngsw-14, ngsw-38]', async () => {
			await renderThumb(true);
			expect(screen.getByTestId('thumb')).toHaveAttribute('data-state', 'checked');
		});
	});
});
