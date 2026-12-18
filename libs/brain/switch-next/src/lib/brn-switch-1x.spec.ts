import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { axe } from '@spartan-ng/brain/testing';
import { render, screen } from '@testing-library/angular';
import { userEvent as browserUserEvent } from 'vitest/browser';
import { BrnSwitchImports } from '../index';

@Component({
	selector: 'brn-switch-signal-form',
	imports: [BrnSwitchImports, FormField],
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
	imports: [BrnSwitchImports, FormField],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-switch required aria-label="switch" [formField]="form.switch"><brn-switch-thumb /></brn-switch>
	`,
})
class BrnSwitchStaticRequiredSignalFormSpec {
	private readonly _model = signal({ switch: false });
	public readonly form = form(this._model);
}

const imports = [...BrnSwitchImports];

type Options = Partial<{ focus: boolean; focusVisible: boolean; disabled: boolean }>;

async function validateAttributes(shouldBeChecked: boolean, opts?: Options): Promise<void> {
	const switchElement = await screen.findByRole('switch');
	const containerElement = await screen.findByTestId('brnSwitch');
	const present = (on: boolean | undefined) => (on === true ? '' : null);

	expect(switchElement).toBeInTheDocument();
	expect(switchElement).toHaveAttribute('type', 'button');
	expect(switchElement).toHaveAttribute('id', 'switchId');
	expect(switchElement).not.toHaveAttribute('name');
	expect(screen.getByRole('checkbox', { hidden: true })).toHaveAttribute('name', 'switchName');
	expect(await axe(switchElement)).toHaveNoViolations();

	expect(containerElement).toHaveAttribute('id', 'switchId-switch');
	expect(containerElement).not.toHaveAttribute('name');
	for (const element of [switchElement, containerElement]) {
		expect(element.getAttribute('data-checked')).toBe(present(shouldBeChecked));
		expect(element.getAttribute('data-unchecked')).toBe(present(!shouldBeChecked));
		expect(element).not.toHaveAttribute('data-state');
		expect(element.getAttribute('data-disabled')).toBe(present(opts?.disabled));
		expect(element.getAttribute('data-focused')).toBe(present(opts?.focus));
		expect(element.getAttribute('data-focus-visible')).toBe(present(opts?.focusVisible));
	}
	expect(await axe(containerElement)).toHaveNoViolations();
}

const validateSwitchOn = (opts?: Options) => validateAttributes(true, opts);
const validateSwitchOff = (opts?: Options) => validateAttributes(false, opts);

const TEMPLATES = {
	'with aria-label': `
		<brn-switch id="switchId" name="switchName" data-testid="brnSwitch" aria-label="switch">
			<brn-switch-thumb />
		</brn-switch>`,
	'inside <label>': `
		<label>
			Switch Inside Label
			<brn-switch id="switchId" data-testid="brnSwitch" name="switchName"><brn-switch-thumb /></brn-switch>
		</label>`,
	'outside <label> with aria-labelledby': `
		<label id="labelId" for="switchId">Switch Outside Label with ariaLabelledBy</label>
		<brn-switch id="switchId" name="switchName" data-testid="brnSwitch" aria-labelledby="labelId">
			<brn-switch-thumb />
		</brn-switch>`,
	'outside <label> with for and id': `
		<label for="switchId">Switch Outside Label with id</label>
		<brn-switch id="switchId" name="switchName" data-testid="brnSwitch"><brn-switch-thumb /></brn-switch>`,
};

const LABELS: Record<keyof typeof TEMPLATES, RegExp | null> = {
	'with aria-label': null,
	'inside <label>': /switch inside label/i,
	'outside <label> with aria-labelledby': /switch outside label with arialabelledby/i,
	'outside <label> with for and id': /switch outside label with id/i,
};

async function setup(name: keyof typeof TEMPLATES) {
	await render(TEMPLATES[name], { imports });
	const label = LABELS[name];
	return {
		clickTarget: label === null ? screen.getByRole('switch') : screen.getByText(label),
	};
}

async function clickToggles(name: keyof typeof TEMPLATES): Promise<void> {
	const { clickTarget } = await setup(name);
	await validateSwitchOff();
	await browserUserEvent.click(clickTarget);
	await validateSwitchOn({ focus: true });
	await browserUserEvent.click(clickTarget);
	await validateSwitchOff({ focus: true });
}

async function keyToggles(name: keyof typeof TEMPLATES, key: 'Enter' | 'Space'): Promise<void> {
	await setup(name);
	const press = key === 'Enter' ? '{Enter}' : ' ';
	const options = { focus: true, focusVisible: true };
	await validateSwitchOff();
	await browserUserEvent.keyboard(`{Tab}${press}`);
	await validateSwitchOn(options);
	await browserUserEvent.keyboard(press);
	await validateSwitchOff(options);
	await browserUserEvent.keyboard(press);
	await validateSwitchOn(options);
}

describe('BrnSwitch, 1.x brn-switch.spec', () => {
	describe('with aria-label', () => {
		it('unchecked by default [old-sw-6]', async () => {
			await setup('with aria-label');
			await validateSwitchOff();
			expect(screen.getByRole('switch')).toHaveAccessibleName('switch');
		});

		it('exposes required and invalid state on the switch button [old-sw-9]', async () => {
			const view = await render(BrnSwitchSignalFormSpec);
			view.fixture.componentInstance.form.switch().markAsTouched();
			view.detectChanges();

			const switchElement = screen.getByRole('switch');
			const hostElement = switchElement.closest('brn-switch');
			expect(switchElement).toHaveAttribute('aria-required', 'true');
			expect(switchElement).toHaveAttribute('aria-invalid', 'true');
			expect(switchElement).toHaveAttribute('data-matches-spartan-invalid', 'true');
			expect(hostElement).not.toHaveAttribute('aria-required');
			expect(hostElement).not.toHaveAttribute('aria-invalid');
		});

		it('preserves static required when the form field has no required validator [old-sw-10, ng-sw-1]', async () => {
			await render(BrnSwitchStaticRequiredSignalFormSpec);
			expect(screen.getByRole('switch')).toHaveAttribute('aria-required', 'true');
		});

		it('mouse click on element toggles [old-sw-11]', () => clickToggles('with aria-label'));
		it('focus with tab and enter toggles [old-sw-12]', () => keyToggles('with aria-label', 'Enter'));
		it('focus with tab and space toggles [old-sw-13]', () => keyToggles('with aria-label', 'Space'));
	});

	describe('inside <label>', () => {
		it('unchecked by default [old-sw-14]', async () => {
			await setup('inside <label>');
			await validateSwitchOff();
			expect(screen.getByRole('switch')).toHaveAccessibleName('Switch Inside Label');
		});
		it('mouse click on element toggles [old-sw-15]', () => clickToggles('inside <label>'));
		it('focus with tab and enter toggles [old-sw-16]', () => keyToggles('inside <label>', 'Enter'));
		it('focus with tab and space toggles [old-sw-17]', () => keyToggles('inside <label>', 'Space'));
	});

	describe('outside <label> with aria-labelledby', () => {
		it('unchecked by default [old-sw-18, ng-sw-5]', async () => {
			await setup('outside <label> with aria-labelledby');
			await validateSwitchOff();
			expect(screen.getByRole('switch')).toHaveAttribute('aria-labelledby', 'labelId');
		});
		it('mouse click on element toggles [old-sw-19]', () => clickToggles('outside <label> with aria-labelledby'));
		it('focus with tab and enter toggles [old-sw-20]', () =>
			keyToggles('outside <label> with aria-labelledby', 'Enter'));
		it('focus with tab and space toggles [old-sw-21]', () =>
			keyToggles('outside <label> with aria-labelledby', 'Space'));
	});

	describe('outside <label> with for and id', () => {
		it('unchecked by default [old-sw-22]', async () => {
			await setup('outside <label> with for and id');
			await validateSwitchOff();
			expect(screen.getByRole('switch')).toHaveAccessibleName('Switch Outside Label with id');
		});
		it('mouse click on element toggles [old-sw-23]', () => clickToggles('outside <label> with for and id'));
		it('focus with tab and enter toggles [old-sw-24]', () => keyToggles('outside <label> with for and id', 'Enter'));
		it('focus with tab and space toggles [old-sw-25]', () => keyToggles('outside <label> with for and id', 'Space'));
	});

	describe('size', () => {
		it('defaults data-size to "default" on the button [old-sw-26, ng-sw-2]', async () => {
			await render(`<brn-switch aria-label="switch"><brn-switch-thumb /></brn-switch>`, { imports });
			expect(screen.getByRole('switch')).toHaveAttribute('data-size', 'default');
		});

		it('reflects the size input on the button [old-sw-27, ng-sw-2]', async () => {
			await render(`<brn-switch size="sm" aria-label="switch"><brn-switch-thumb /></brn-switch>`, { imports });
			expect(screen.getByRole('switch')).toHaveAttribute('data-size', 'sm');
		});
	});

	describe('thumb data-checked and data-unchecked', () => {
		const renderThumb = (checked: boolean) =>
			render(
				`<brn-switch [checked]="${checked}" aria-label="switch"><brn-switch-thumb data-testid="thumb" /></brn-switch>`,
				{ imports },
			);

		it('is unchecked by default [old-sw-28]', async () => {
			await renderThumb(false);
			expect(screen.getByTestId('thumb')).toHaveAttribute('data-unchecked', '');
			expect(screen.getByTestId('thumb')).not.toHaveAttribute('data-checked');
		});

		it('reflects the checked state [old-sw-29]', async () => {
			await renderThumb(true);
			expect(screen.getByTestId('thumb')).toHaveAttribute('data-checked', '');
			expect(screen.getByTestId('thumb')).not.toHaveAttribute('data-unchecked');
		});
	});
});
