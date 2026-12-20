import { Directive, inject, input, type OnInit, TemplateRef, ViewContainerRef } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import {
	hiddenInput,
	joinedValue,
	otpImports,
	otpSlots,
	otpTemplate,
	renderOtp,
	textboxes,
} from './testing/brn-input-otp-testing.test';

@Directive({ selector: '[brnTestPortal]' })
class TestPortal implements OnInit {
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _views = inject(ViewContainerRef);
	public readonly container = input.required<HTMLElement>({ alias: 'brnTestPortal' });

	ngOnInit(): void {
		const view = this._views.createEmbeddedView(this._template);
		view.detectChanges();
		this.container().append(...(view.rootNodes as Node[]));
	}
}

const imports = [...otpImports, TestPortal];

function submitSpy() {
	return vi.fn((event: SubmitEvent) => {
		event.preventDefault();
		return new FormData(event.currentTarget as HTMLFormElement).get('otp');
	});
}

describe('BrnInputOtp, Base UI OTPFieldRoot: form', () => {
	it('blocks form submission while the code is incomplete [otp-116]', async () => {
		await render(
			`<form data-testid="form">${otpTemplate('defaultValue="123" name="otp" required')}<button type="submit">Submit</button></form>`,
			{
				imports,
			},
		);
		expect(screen.getByTestId<HTMLFormElement>('form').checkValidity()).toBe(false);
	});

	it('allows form submission when the code is complete [otp-117]', async () => {
		await render(
			`<form data-testid="form">${otpTemplate('defaultValue="123456" name="otp" required')}<button type="submit">Submit</button></form>`,
			{ imports },
		);
		expect(screen.getByTestId<HTMLFormElement>('form').checkValidity()).toBe(true);
	});

	it('renders the hidden validation input with the provided name [otp-118]', async () => {
		await renderOtp('name="otp"');
		expect(document.querySelector('input[name="otp"]')).not.toBeNull();
	});

	it('redirects hidden validation input focus to the first visible slot [otp-119]', async () => {
		await renderOtp('name="otp"');
		const hidden = document.querySelector<HTMLInputElement>('input[name="otp"]');
		expect(hidden).not.toBeNull();
		hidden?.focus();
		expect(textboxes()[0]).toHaveFocus();
	});

	it('accepts valid hidden-input autofill and moves focus to the first slot when autofill is cleared [otp-120]', async () => {
		const change = vi.fn();
		const invalid = vi.fn();
		const view = await renderOtp('name="otp" (valueChange)="change($event)" (valueInvalid)="invalid($event)"', {
			change,
			invalid,
		});
		const inputs = textboxes();
		const hidden = hiddenInput();
		expect(hidden).not.toBeNull();
		if (hidden === null) return;
		fireEvent.input(hidden, { target: { value: '123456' } });
		expect(joinedValue()).toBe('123456');
		expect(inputs[5]).toHaveFocus();
		expect(invalid).not.toHaveBeenCalled();
		fireEvent.input(hidden, { target: { value: '' } });
		await view.fixture.whenStable();
		expect(joinedValue()).toBe('');
		expect(inputs[0]).toHaveFocus();
		expect(inputs[0]).toHaveAttribute('tabindex', '0');
		expect(inputs[5]).toHaveAttribute('tabindex', '-1');
		expect(change.mock.calls.map((call) => call[0])).toEqual(['123456', '']);
		expect(invalid).not.toHaveBeenCalled();
	});

	it.each([
		['readonly', 'readonly', 'true'],
		['disabled', 'disabled', null],
	] as const)('ignores hidden-input autofill when %s inside a field [otp-123]', async (_, lock, ariaInvalid) => {
		const change = vi.fn();
		const invalid = vi.fn();
		const complete = vi.fn();
		await render(
			`<form brnForm [errors]="{ otp: 'test' }">
				<div brnField name="otp">
					<brn-input-otp length="6" ${lock} (valueChange)="change($event)" (valueInvalid)="invalid($event)" (valueComplete)="complete($event)">${otpSlots(6)}</brn-input-otp>
					<span brnFieldError data-testid="error"></span>
				</div>
			</form>`,
			{ imports, componentProperties: { change, invalid, complete } },
		);
		const hidden = document.querySelector<HTMLInputElement>('input[name="otp"]');
		expect(hidden).not.toBeNull();
		expect(screen.getByTestId('error')).toHaveTextContent('test');
		const inputs = textboxes();
		expect(inputs.map((field) => field.getAttribute('aria-invalid'))).toEqual(inputs.map(() => ariaInvalid));
		if (hidden !== null) fireEvent.input(hidden, { target: { value: '12a34b56' } });
		expect(joinedValue()).toBe('');
		expect(change).not.toHaveBeenCalled();
		expect(invalid).not.toHaveBeenCalled();
		expect(complete).not.toHaveBeenCalled();
		expect(screen.getByTestId('error')).toHaveTextContent('test');
	});

	it.each(['readonly', 'disabled'])('ignores hidden-input autofill when %s outside a field [otp-124]', async (lock) => {
		const change = vi.fn();
		const invalid = vi.fn();
		const complete = vi.fn();
		await renderOtp(
			`${lock} name="otp" (valueChange)="change($event)" (valueInvalid)="invalid($event)" (valueComplete)="complete($event)"`,
			{
				change,
				invalid,
				complete,
			},
		);
		const hidden = document.querySelector<HTMLInputElement>('input[name="otp"]');
		expect(hidden).not.toBeNull();
		const inputs = textboxes();
		expect(inputs.map((field) => field.getAttribute('aria-invalid'))).toEqual(inputs.map(() => null));
		if (hidden !== null) fireEvent.input(hidden, { target: { value: '12a34b56' } });
		expect(joinedValue()).toBe('');
		expect(change).not.toHaveBeenCalled();
		expect(invalid).not.toHaveBeenCalled();
		expect(complete).not.toHaveBeenCalled();
	});
});

describe('BrnInputOtp, Base UI OTPFieldRoot: autoSubmit', () => {
	it('does not auto-submit the owning form when the OTP becomes complete by default [otp-125]', async () => {
		const submit = submitSpy();
		await render(`<form (submit)="submit($event)">${otpTemplate()}<button type="submit">Submit</button></form>`, {
			imports,
			componentProperties: { submit },
		});
		fireEvent.input(textboxes()[0], { target: { value: '123456' } });
		expect(joinedValue()).toBe('123456');
		expect(submit).not.toHaveBeenCalled();
	});

	it('submits its own form when an unscoped control in another form mounts later [otp-126]', async () => {
		const submit = submitSpy();
		const other = submitSpy();
		await render(
			`<form (submit)="submit($event)">${otpTemplate('autoSubmit')}</form>
			<form (submit)="other($event)"><input brnFieldControl aria-label="Unrelated input" /></form>`,
			{ imports, componentProperties: { submit, other } },
		);
		fireEvent.input(textboxes()[0], { target: { value: '123456' } });
		expect(submit).toHaveBeenCalledTimes(1);
		expect(other).not.toHaveBeenCalled();
	});

	it.each([
		[
			'the root is portaled',
			`<ng-template [brnTestPortal]="body"><div brnInputOtpRoot length="6" autoSubmit>${otpSlots(6)}
				<ng-template [brnTestPortal]="form"><brn-input-otp-hidden-input /></ng-template></div></ng-template>`,
		],
		[
			'the inputs are portaled',
			`<brn-input-otp length="6" autoSubmit><ng-template [brnTestPortal]="body">${otpSlots(6)}</ng-template></brn-input-otp>`,
		],
	])('submits the hidden input form when %s [otp-127]', async (_, inner) => {
		const submit = submitSpy();
		const body = document.body.appendChild(document.createElement('div'));
		try {
			await render(`<form #form (submit)="submit($event)">${inner}</form>`, {
				imports,
				componentProperties: { submit, body },
			});
			const [first] = textboxes();
			expect(first.form).toBe(null);
			fireEvent.input(first, { target: { value: '123456' } });
			expect(submit).toHaveBeenCalledTimes(1);
		} finally {
			body.remove();
		}
	});

	it('submits the completed named OTP value from the owning form when enabled [otp-128]', async () => {
		const submit = submitSpy();
		await render(
			`<form (submit)="submit($event)">${otpTemplate('name="otp" required autoSubmit')}<button type="submit">Submit</button></form>`,
			{
				imports,
				componentProperties: { submit },
			},
		);
		fireEvent.input(textboxes()[0], { target: { value: '123456' } });
		expect(joinedValue()).toBe('123456');
		expect(submit).toHaveBeenCalledTimes(1);
		expect(submit.mock.results[0]?.value).toBe('123456');
	});

	it('keeps the completed value when the owning form has no requestSubmit method [otp-129]', async () => {
		const submit = submitSpy();
		const complete = vi.fn();
		await render(
			`<form aria-label="verification" (submit)="submit($event)">${otpTemplate('name="otp" autoSubmit (valueComplete)="complete($event)"')}</form>`,
			{
				imports,
				componentProperties: { submit, complete },
			},
		);
		const form = screen.getByRole<HTMLFormElement>('form', { name: 'verification' });
		Object.defineProperty(form, 'requestSubmit', { configurable: true, value: undefined });
		fireEvent.input(textboxes()[0], { target: { value: '123456' } });
		expect(joinedValue()).toBe('123456');
		expect(complete).toHaveBeenCalledTimes(1);
		expect(submit).not.toHaveBeenCalled();
	});

	it('auto-submits a field form without console errors [otp-130]', async () => {
		const submitted = vi.fn();
		const error = vi.spyOn(console, 'error');
		try {
			await render(
				`<form brnForm (formSubmit)="submitted()"><div brnField name="otp">${otpTemplate('autoSubmit')}</div></form>`,
				{
					imports,
					componentProperties: { submitted },
				},
			);
			fireEvent.input(textboxes()[0], { target: { value: '123456' } });
			expect(joinedValue()).toBe('123456');
			expect(submitted).toHaveBeenCalledTimes(1);
			expect(error).not.toHaveBeenCalled();
		} finally {
			error.mockRestore();
		}
	});

	it('blocks an invalid field form auto-submit without console errors [otp-131]', async () => {
		const submitted = vi.fn();
		const error = vi.spyOn(console, 'error');
		try {
			const view = await render(
				`<form brnForm (formSubmit)="submitted()">
					<div brnField name="otp" [validate]="validate">${otpTemplate('autoSubmit')}<span brnFieldError data-testid="error"></span></div>
				</form>`,
				{ imports, componentProperties: { submitted, validate: () => 'Invalid OTP' } },
			);
			fireEvent.input(textboxes()[0], { target: { value: '123456' } });
			await view.fixture.whenStable();
			expect(joinedValue()).toBe('123456');
			expect(submitted).not.toHaveBeenCalled();
			expect(screen.getByTestId('error')).toHaveTextContent('Invalid OTP');
			expect(error).not.toHaveBeenCalled();
		} finally {
			error.mockRestore();
		}
	});

	it('keeps focus on the first invalid field when auto-submit is blocked [otp-132]', async () => {
		await render(
			`<form brnForm>
				<div brnField name="email" [validate]="required">
					<label brnFieldLabel>Email</label><input brnFieldControl /><span brnFieldError></span>
				</div>
				<div brnField name="otp">${otpTemplate('autoSubmit')}</div>
			</form>`,
			{ imports, componentProperties: { required: () => 'Required' } },
		);
		const email = screen.getByRole('textbox', { name: 'Email' });
		const [, first] = textboxes();
		expect(textboxes()[0]).toBe(email);
		fireEvent.input(first, { target: { value: '123456' } });
		expect(email).toHaveAttribute('aria-invalid', 'true');
		expect(email).toHaveFocus();
	});

	it('does not submit the owning form before the OTP becomes complete when enabled [otp-133]', async () => {
		const submit = submitSpy();
		await render(
			`<form (submit)="submit($event)">${otpTemplate('autoSubmit')}<button type="submit">Submit</button></form>`,
			{
				imports,
				componentProperties: { submit },
			},
		);
		fireEvent.input(textboxes()[0], { target: { value: '12345' } });
		expect(joinedValue()).toBe('12345');
		expect(submit).not.toHaveBeenCalled();
	});

	it('submits an associated external form when used with `autoSubmit` [otp-134]', async () => {
		const submit = submitSpy();
		await render(
			`<form id="verification-form" (submit)="submit($event)"><button type="submit">Submit</button></form>
			${otpTemplate('form="verification-form" name="otp" autoSubmit')}`,
			{ imports, componentProperties: { submit } },
		);
		fireEvent.input(textboxes()[0], { target: { value: '123456' } });
		expect(joinedValue()).toBe('123456');
		expect(submit).toHaveBeenCalledTimes(1);
		expect(submit.mock.results[0]?.value).toBe('123456');
	});

	it('does not submit an ancestor form when the explicit form id is not a form [otp-135]', async () => {
		const submit = submitSpy();
		await render(
			`<div id="verification-form"></div>
			<form (submit)="submit($event)">${otpTemplate('form="verification-form" name="otp" autoSubmit')}</form>`,
			{ imports, componentProperties: { submit } },
		);
		fireEvent.input(textboxes()[0], { target: { value: '123456' } });
		expect(joinedValue()).toBe('123456');
		expect(submit).not.toHaveBeenCalled();
	});
});
