import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmInput } from '@spartan-ng/helm/input-next';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { HlmFieldImports } from '../index';

@Component({
	selector: 'hlm-field-parts-host',
	imports: [...HlmFieldImports, HlmInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<fieldset hlmFieldSet [disabled]="disabled()">
			<legend hlmFieldLegend [variant]="variant()">Profile</legend>
			<div hlmFieldGroup>
				<div hlmField [orientation]="orientation()">
					<div hlmFieldContent>
						<label hlmFieldLabel for="name">Name</label>
						<div hlmFieldTitle>Title</div>
						<p hlmFieldDescription>Shown on your profile.</p>
					</div>
					<input hlmInput id="name" />
				</div>
				<hlm-field-separator>or</hlm-field-separator>
			</div>
		</fieldset>
	`,
})
class PartsHost {
	public readonly orientation = signal<'vertical' | 'horizontal' | 'responsive'>('vertical');
	public readonly variant = signal<'legend' | 'label'>('legend');
	public readonly disabled = signal(false);
}

@Component({
	selector: 'hlm-field-forms-host',
	imports: [ReactiveFormsModule, HlmFieldImports, HlmInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField validationMode="onBlur">
				<label hlmFieldLabel for="email">Email</label>
				<input hlmInput id="email" formControlName="email" />
				<p hlmFieldDescription>We will email you updates.</p>
				<hlm-field-error class="custom-error">Provide a valid email address.</hlm-field-error>
				<hlm-field-error validator="email">Not an email address.</hlm-field-error>
				<hlm-field-error forceShow id="forced">Always here.</hlm-field-error>
			</div>
		</form>
	`,
})
class FormsHost {
	public readonly form = new FormGroup({
		email: new FormControl('', { validators: [Validators.required, Validators.email] }),
	});
}

const zoneless = { providers: [provideZonelessChangeDetection()] };

describe('HlmField parts', () => {
	it('marks every part with its slot and classes', async () => {
		const view = await render(PartsHost, zoneless);
		const slot = (name: string) => view.container.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;

		await expect.element(slot('field-set')).toHaveClass('spartan-field-set', 'flex', 'flex-col');
		await expect.element(slot('field-legend')).toHaveClass('spartan-field-legend');
		await expect
			.element(slot('field-group'))
			.toHaveClass('spartan-field-group', 'group/field-group', '@container/field-group', 'flex', 'w-full', 'flex-col');
		await expect.element(slot('field')).toHaveClass('spartan-field', 'group/field', 'flex', 'w-full', 'flex-col');
		await expect
			.element(slot('field-content'))
			.toHaveClass('spartan-field-content', 'group/field-content', 'flex', 'flex-1', 'flex-col', 'leading-snug');
		await expect
			.element(screen.getByText('Name'))
			.toHaveClass('spartan-field-label', 'spartan-label', 'peer/field-label');
		expect(screen.getByText('Name')).toHaveAttribute('data-slot', 'field-label');
		await expect.element(screen.getByText('Title')).toHaveClass('spartan-field-title', 'flex', 'w-fit', 'items-center');
		expect(screen.getByText('Title')).toHaveAttribute('data-slot', 'field-label');
		await expect
			.element(slot('field-description'))
			.toHaveClass('spartan-field-description', 'leading-normal', 'font-normal');
		await expect.element(slot('field-separator')).toHaveClass('spartan-field-separator', 'relative');
		expect(slot('field-separator').querySelector('[data-slot="separator"]')).toHaveClass('absolute', 'inset-0');
		expect(slot('field-separator-content')).toHaveTextContent('or');
		expect(slot('field-separator-content')).toHaveClass('spartan-field-separator-content', 'bg-background');
	});

	it('is a group and reflects its orientation', async () => {
		const view = await render(PartsHost, zoneless);
		const field = screen.getByRole('group', { name: '' });
		expect(field).toHaveAttribute('data-slot', 'field');
		expect(field).toHaveAttribute('data-orientation', 'vertical');
		await expect.element(field).toHaveClass('spartan-field-orientation-vertical');

		view.fixture.componentInstance.orientation.set('horizontal');
		await view.fixture.whenStable();
		expect(field).toHaveAttribute('data-orientation', 'horizontal');
		await expect.element(field).toHaveClass('spartan-field-orientation-horizontal', 'flex-row', 'items-center');
		await expect.element(field).not.toHaveClass('flex-col');

		view.fixture.componentInstance.orientation.set('responsive');
		await view.fixture.whenStable();
		expect(field).toHaveAttribute('data-orientation', 'responsive');
		await expect.element(field).toHaveClass('spartan-field-orientation-responsive', '@md/field-group:flex-row');
	});

	it('reflects the legend variant and names the fieldset by its legend', async () => {
		const view = await render(PartsHost, zoneless);
		const legend = screen.getByText('Profile');
		expect(legend).toHaveAttribute('data-variant', 'legend');
		expect(legend.id).toBeTruthy();
		await expect.element(view.container.querySelector('fieldset')!).toHaveAttribute('aria-labelledby', legend.id);

		view.fixture.componentInstance.variant.set('label');
		await view.fixture.whenStable();
		expect(legend).toHaveAttribute('data-variant', 'label');
	});

	it('disables the fields of a disabled field set', async () => {
		const view = await render(PartsHost, zoneless);
		const fieldset = view.container.querySelector('fieldset')!;
		const field = view.container.querySelector<HTMLElement>('[data-slot="field"]')!;
		expect(fieldset).not.toHaveAttribute('data-disabled');
		expect(field).not.toHaveAttribute('data-disabled');

		view.fixture.componentInstance.disabled.set(true);
		await view.fixture.whenStable();
		expect(fieldset.disabled).toBe(true);
		expect(fieldset).toHaveAttribute('data-disabled', '');
		expect(screen.getByText('Profile')).toHaveAttribute('data-disabled', '');
		await expect.element(field).toHaveAttribute('data-disabled', '');
		expect(screen.getByRole('textbox')).toBeDisabled();
	});

	it('associates the label and the description with the input', async () => {
		await render(PartsHost, zoneless);
		const input = screen.getByRole('textbox');
		const label = screen.getByText('Name');
		const description = screen.getByText('Shown on your profile.');

		await expect.element(label).toHaveAttribute('for', input.id);
		await expect.element(input).toHaveAttribute('aria-labelledby', label.id);
		await expect.element(input).toHaveAttribute('aria-describedby', description.id);
		expect(input).toHaveAccessibleName('Name');
		expect(input).toHaveAccessibleDescription('Shown on your profile.');

		await userEvent.click(label);
		expect(input).toHaveFocus();
		await expect.element(label).toHaveAttribute('data-focused', '');
	});
});

describe('HlmField with a reactive form', () => {
	it('hides its errors and reports nothing before the control is touched', async () => {
		const view = await render(FormsHost, zoneless);
		const input = screen.getByRole('textbox');
		const description = screen.getByText('We will email you updates.');
		const [first, second, third] = [...view.container.querySelectorAll<HTMLElement>('[data-slot="field-error"]')] as [
			HTMLElement,
			HTMLElement,
			HTMLElement,
		];

		expect(view.container.querySelectorAll('[data-slot="field-error"]')).toHaveLength(3);
		for (const error of [first, second, third]) expect(error).toHaveAttribute('role', 'alert');
		expect(first).not.toBeVisible();
		expect(first).toHaveTextContent('');
		expect(second).not.toBeVisible();
		expect(third).toBeVisible();
		expect(third).toHaveTextContent('Always here.');
		expect(third).toHaveAttribute('id', 'forced');
		expect(view.container.querySelectorAll('#forced')).toHaveLength(1);

		expect(input).not.toHaveAttribute('aria-invalid');
		expect(view.container.querySelector('[data-slot="field"]')).not.toHaveAttribute('data-invalid');
		await expect.element(input).toHaveAttribute('aria-describedby', `${description.id} forced`);
	});

	it('marks the field and the input invalid after touch and describes the input by the shown error', async () => {
		const view = await render(FormsHost, zoneless);
		const input = screen.getByRole('textbox');
		const field = view.container.querySelector<HTMLElement>('[data-slot="field"]')!;
		const description = screen.getByText('We will email you updates.');
		const [first, second] = [...view.container.querySelectorAll<HTMLElement>('[data-slot="field-error"]')] as [
			HTMLElement,
			HTMLElement,
		];

		await userEvent.click(input);
		await userEvent.tab();

		await expect.element(input).toHaveAttribute('aria-invalid', 'true');
		expect(input).toHaveAttribute('data-invalid', '');
		expect(input).toHaveAttribute('data-touched', '');
		expect(field).toHaveAttribute('data-invalid', '');
		expect(field).toHaveAttribute('data-touched', '');
		expect(screen.getByText('Email')).toHaveAttribute('data-invalid', '');

		expect(first).toBeVisible();
		expect(first).toHaveTextContent('Provide a valid email address.');
		await expect.element(first).toHaveClass('spartan-field-error', 'font-normal', 'custom-error');
		expect(first.closest('hlm-field-error')).toHaveClass('contents');
		expect(second).not.toBeVisible();
		expect(input).toHaveAttribute('aria-describedby', `${description.id} ${first.id} forced`);
		expect(input).toHaveAccessibleDescription('We will email you updates. Provide a valid email address. Always here.');
	});

	it('shows the error of the validator it names and clears every error once the value is valid', async () => {
		const view = await render(FormsHost, zoneless);
		const input = screen.getByRole('textbox');
		const [first, second, third] = [...view.container.querySelectorAll<HTMLElement>('[data-slot="field-error"]')] as [
			HTMLElement,
			HTMLElement,
			HTMLElement,
		];

		await userEvent.type(input, 'nope');
		await userEvent.tab();
		await expect.element(second).toBeVisible();
		expect(second).toHaveTextContent('Not an email address.');
		expect(first).toBeVisible();
		expect(input.getAttribute('aria-describedby')?.split(' ')).toContain(second.id);

		await userEvent.type(input, '@example.com');
		await expect.element(input).not.toHaveAttribute('aria-invalid');
		expect(first).not.toBeVisible();
		expect(second).not.toBeVisible();
		expect(third).toBeVisible();
		expect(view.container.querySelector('[data-slot="field"]')).toHaveAttribute('data-valid', '');
	});
});

describe('HlmField without a forms library', () => {
	it('shows the message of the field when nothing is projected into the error', async () => {
		const view = await render(
			`<div hlmField [validate]="validate" validationMode="onChange">
				<label hlmFieldLabel>Code</label>
				<input hlmInput />
				<hlm-field-error />
			</div>`,
			{
				imports: [...HlmFieldImports, HlmInput],
				componentProperties: {
					validate: (value: unknown) => (value === 'ok' ? null : ['Too short.', 'Not ok.']),
				},
				...zoneless,
			},
		);
		const input = screen.getByRole('textbox');
		const error = view.container.querySelector<HTMLElement>('[data-slot="field-error"]')!;
		expect(error).not.toBeVisible();

		await userEvent.type(input, 'x');
		await expect.element(error).toBeVisible();
		expect([...error.querySelectorAll('li')].map((item) => item.textContent)).toEqual(['Too short.', 'Not ok.']);
		expect(error.querySelector('ul')).toHaveClass('ml-4', 'list-disc');
		expect(input).toHaveAttribute('aria-invalid', 'true');
		expect(input).toHaveAttribute('aria-describedby', error.id);

		await userEvent.type(input, '{Backspace}ok');
		await expect.element(error).not.toBeVisible();
		expect(input).not.toHaveAttribute('aria-invalid');
	});

	it('shows a single message as text and an error with match set regardless of validity', async () => {
		const view = await render(
			`<div hlmField [validate]="validate" validationMode="onChange">
				<input hlmInput />
				<hlm-field-error id="own" />
				<hlm-field-error id="always" match>Always.</hlm-field-error>
			</div>`,
			{
				imports: [...HlmFieldImports, HlmInput],
				componentProperties: { validate: (value: unknown) => (value === 'ok' ? null : 'Not ok.') },
				...zoneless,
			},
		);
		const own = view.container.querySelector<HTMLElement>('#own')!;
		const always = view.container.querySelector<HTMLElement>('#always')!;
		expect(always).toBeVisible();
		expect(own).not.toBeVisible();

		await userEvent.type(screen.getByRole('textbox'), 'x');
		await expect.element(own).toBeVisible();
		expect(own).toHaveTextContent('Not ok.');
		expect(own.querySelector('ul')).toBeNull();
	});

	it('is invalid and disabled through its inputs', async () => {
		const view = await render(
			`<div hlmField data-invalid="true" disabled name="code"><label hlmFieldLabel>Code</label><input hlmInput /></div>
			<div hlmField forceInvalid><input hlmInput aria-label="Other" /></div>
			<div hlmField invalid><input hlmInput aria-label="Third" /></div>`,
			{ imports: [...HlmFieldImports, HlmInput], ...zoneless },
		);
		const [first, second, third] = [...view.container.querySelectorAll<HTMLElement>('[data-slot="field"]')] as [
			HTMLElement,
			HTMLElement,
			HTMLElement,
		];
		const [code, other, last] = screen.getAllByRole('textbox');
		await expect.element(first).toHaveAttribute('data-disabled', '');
		expect(first).toHaveAttribute('data-invalid', '');
		expect(code).toBeDisabled();
		expect(code).toHaveAttribute('name', 'code');
		await expect.element(screen.getByText('Code')).toHaveClass('group-data-disabled/field:opacity-50');
		await expect.element(second).toHaveAttribute('data-invalid', '');
		expect(second).toHaveAttribute('data-matches-spartan-invalid', 'true');
		expect(other).toHaveAttribute('aria-invalid', 'true');
		await expect.element(third).toHaveAttribute('data-invalid', '');
		expect(last).toHaveAttribute('aria-invalid', 'true');
	});

	it('follows a bound data-invalid input', async () => {
		const view = await render(`<div hlmField [data-invalid]="invalid"><input hlmInput /></div>`, {
			imports: [...HlmFieldImports, HlmInput],
			componentProperties: { invalid: false },
			...zoneless,
		});
		const field = view.container.querySelector<HTMLElement>('[data-slot="field"]')!;
		const input = screen.getByRole('textbox');
		expect(field).not.toHaveAttribute('data-invalid');
		expect(input).not.toHaveAttribute('aria-invalid');

		await view.rerender({ componentProperties: { invalid: true } });
		await expect.element(field).toHaveAttribute('data-invalid', '');
		await expect.element(input).toHaveAttribute('aria-invalid', 'true');
	});
});

describe('HlmField parts, inputs bound through the directives', () => {
	it('passes a bound for, id and nativeLabel to the field label', async () => {
		await render(
			`<div hlmField>
				<label hlmFieldLabel [id]="'code-label'" [for]="'code'">Code</label>
				<span hlmFieldLabel [nativeLabel]="false" data-testid="span">Span</span>
				<input hlmInput [id]="'code'" />
			</div>`,
			{ imports: [...HlmFieldImports, HlmInput], ...zoneless },
		);
		const label = screen.getByText('Code');
		expect(label).toHaveAttribute('id', 'code-label');
		expect(label).toHaveAttribute('for', 'code');
		expect(screen.getByTestId('span')).not.toHaveAttribute('for');
	});

	it('passes a bound showErrors to the field', async () => {
		const view = await render(
			`<div hlmField [showErrors]="always" [validate]="validate">
				<input hlmInput />
				<hlm-field-error />
			</div>`,
			{
				imports: [...HlmFieldImports, HlmInput],
				componentProperties: { always: () => true, validate: () => 'Always wrong.' },
				...zoneless,
			},
		);
		const error = view.container.querySelector<HTMLElement>('[data-slot="field-error"]')!;
		await userEvent.type(screen.getByRole('textbox'), 'x');
		await expect.element(error).toBeVisible();
	});
});
