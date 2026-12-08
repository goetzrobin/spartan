import { By } from '@angular/platform-browser';
import { BrnField, BrnFieldA11yService } from '@spartan-ng/brain/field';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnSwitchImports } from '../index';

const imports = [BrnSwitchImports];

type Submitted = FormDataEntryValue | null;

function formDataSpy(name: string) {
	return vi.fn((event: SubmitEvent): Submitted => {
		event.preventDefault();
		return new FormData(event.currentTarget as HTMLFormElement).get(name);
	});
}

function lastResult(spy: ReturnType<typeof formDataSpy>): Submitted | undefined {
	return spy.mock.results.at(-1)?.value as Submitted | undefined;
}

describe('BrnSwitch, Base UI SwitchRoot: Form', () => {
	it('should include the switch value in form submission, matching native checkbox behavior [sw-38]', async () => {
		const user = userEvent.setup();
		const submit = formDataSpy('test-switch');
		await render(
			`<form (submit)="submit($event)"><brn-switch name="test-switch" /><button type="submit">Submit</button></form>`,
			{ imports, componentProperties: { submit } },
		);
		const submitButton = screen.getByText('Submit');
		await user.click(submitButton);
		expect(submit.mock.calls.length).toBe(1);
		expect(lastResult(submit)).toBe(null);

		await user.click(screen.getByRole('switch'));
		await user.click(submitButton);
		expect(submit.mock.calls.length).toBe(2);
		expect(lastResult(submit)).toBe('on');
	});

	it('submits to an external form when `form` is provided [sw-39]', async () => {
		const user = userEvent.setup();
		const submit = formDataSpy('test-switch');
		await render(
			`<form id="external-form" (submit)="submit($event)"><button type="submit">Submit</button></form>
			<brn-switch name="test-switch" form="external-form" />`,
			{ imports, componentProperties: { submit } },
		);
		await user.click(screen.getByRole('switch'));
		await user.click(screen.getByText('Submit'));
		expect(submit.mock.calls.length).toBe(1);
		expect(lastResult(submit)).toBe('on');
	});

	it('submits uncheckedValue to an external form when off [sw-40]', async () => {
		const submit = formDataSpy('test-switch');
		await render(
			`<form id="external-form" (submit)="submit($event)"><button type="submit">Submit</button></form>
			<brn-switch name="test-switch" form="external-form" uncheckedValue="off" />`,
			{ imports, componentProperties: { submit } },
		);
		fireEvent.click(screen.getByText('Submit'));
		expect(submit.mock.calls.length).toBe(1);
		expect(lastResult(submit)).toBe('off');
	});

	it('does not submit uncheckedValue when disabled [sw-41]', async () => {
		const user = userEvent.setup();
		const submit = formDataSpy('test-switch');
		await render(
			`<form (submit)="submit($event)">
				<brn-switch name="test-switch" uncheckedValue="off" disabled />
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		await user.click(screen.getByText('Submit'));
		expect(submit.mock.calls.length).toBe(1);
		expect(lastResult(submit)).toBe(null);
	});

	it('matches native checkbox form submission behavior [sw-42]', async () => {
		const user = userEvent.setup();
		const read = (name: string) =>
			vi.fn((event: SubmitEvent) => {
				event.preventDefault();
				const data = new FormData(event.currentTarget as HTMLFormElement);
				return { get: data.get(name), getAll: data.getAll(name) };
			});
		const nativeSubmit = read('native');
		const customSubmit = read('custom');
		await render(
			`<form (submit)="nativeSubmit($event)">
				<input type="checkbox" name="native" data-testid="native" />
				<button type="submit">Submit native</button>
			</form>
			<form (submit)="customSubmit($event)">
				<brn-switch name="custom" />
				<button type="submit">Submit custom</button>
			</form>`,
			{ imports, componentProperties: { nativeSubmit, customSubmit } },
		);

		await user.click(screen.getByText('Submit native'));
		await user.click(screen.getByText('Submit custom'));
		expect(customSubmit.mock.results.at(-1)?.value).toEqual(nativeSubmit.mock.results.at(-1)?.value);
		expect(customSubmit.mock.results.at(-1)?.value).toEqual({ get: null, getAll: [] });

		await user.click(screen.getByTestId('native'));
		await user.click(screen.getByRole('switch'));
		await user.click(screen.getByText('Submit native'));
		await user.click(screen.getByText('Submit custom'));
		expect(customSubmit.mock.results.at(-1)?.value).toEqual(nativeSubmit.mock.results.at(-1)?.value);
		expect(customSubmit.mock.results.at(-1)?.value).toEqual({ get: 'on', getAll: ['on'] });
	});

	it('should submit uncheckedValue when switch is off and uncheckedValue is specified [sw-43]', async () => {
		const user = userEvent.setup();
		const submit = formDataSpy('test-switch');
		await render(
			`<form (submit)="submit($event)">
				<brn-switch name="test-switch" uncheckedValue="off" />
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		const switchElement = screen.getByRole('switch');
		const submitButton = screen.getByText('Submit');

		await user.click(submitButton);
		expect(submit.mock.calls.length).toBe(1);
		expect(lastResult(submit)).toBe('off');

		await user.click(switchElement);
		await user.click(submitButton);
		expect(submit.mock.calls.length).toBe(2);
		expect(lastResult(submit)).toBe('on');

		await user.click(switchElement);
		await user.click(submitButton);
		expect(submit.mock.calls.length).toBe(3);
		expect(lastResult(submit)).toBe('off');
	});

	it('should submit custom uncheckedValue when switch is off [sw-44]', async () => {
		const user = userEvent.setup();
		const submit = formDataSpy('test-switch');
		await render(
			`<form (submit)="submit($event)">
				<brn-switch name="test-switch" uncheckedValue="false" />
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		const submitButton = screen.getByText('Submit');
		await user.click(submitButton);
		expect(lastResult(submit)).toBe('false');
		await user.click(screen.getByRole('switch'));
		await user.click(submitButton);
		expect(submit.mock.calls.length).toBe(2);
		expect(lastResult(submit)).toBe('on');
	});

	it('submits custom value and uncheckedValue across an off/on/off cycle [sw-45]', async () => {
		const user = userEvent.setup();
		const submit = formDataSpy('test-switch');
		await render(
			`<form (submit)="submit($event)">
				<brn-switch name="test-switch" value="yes" uncheckedValue="no" />
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		const switchElement = screen.getByRole('switch');
		const submitButton = screen.getByText('Submit');

		await user.click(submitButton);
		expect(lastResult(submit)).toBe('no');
		await user.click(switchElement);
		await user.click(submitButton);
		expect(lastResult(submit)).toBe('yes');
		await user.click(switchElement);
		await user.click(submitButton);
		expect(submit.mock.calls.length).toBe(3);
		expect(lastResult(submit)).toBe('no');
	});

	it('triggers native HTML validation on submit [sw-46]', async () => {
		const user = userEvent.setup();
		const submit = formDataSpy('switch');
		const invalid = vi.fn();
		await render(
			`<form (submit)="submit($event)">
				<brn-switch name="switch" required />
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		const input = screen.getByRole<HTMLInputElement>('checkbox', { hidden: true });
		input.addEventListener('invalid', invalid);
		expect(input.validity.valueMissing).toBe(true);

		await user.click(screen.getByText('Submit'));
		expect(invalid).toHaveBeenCalledTimes(1);
		expect(submit).not.toHaveBeenCalled();

		await user.click(screen.getByRole('switch'));
		expect(input.validity.valid).toBe(true);
		await user.click(screen.getByText('Submit'));
		expect(submit).toHaveBeenCalledTimes(1);
	});
});

describe('BrnSwitch in a native form', () => {
	it('keeps its state and its hidden input through a native form reset [ng-sw-7]', async () => {
		const submit = formDataSpy('wifi');
		const view = await render(
			`<form data-testid="form" (submit)="submit($event)">
				<brn-switch name="wifi" uncheckedValue="off" />
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		const switchElement = screen.getByRole('switch');
		const input = screen.getByRole<HTMLInputElement>('checkbox', { hidden: true });
		fireEvent.click(switchElement);
		expect(input.checked).toBe(true);

		screen.getByTestId<HTMLFormElement>('form').reset();
		view.detectChanges();
		expect(switchElement).toHaveAttribute('aria-checked', 'true');
		expect(input.checked).toBe(true);
		fireEvent.click(screen.getByText('Submit'));
		expect(lastResult(submit)).toBe('on');

		fireEvent.click(switchElement);
		screen.getByTestId<HTMLFormElement>('form').reset();
		view.detectChanges();
		expect(switchElement).toHaveAttribute('aria-checked', 'false');
		expect(input.checked).toBe(false);
		fireEvent.click(screen.getByText('Submit'));
		expect(lastResult(submit)).toBe('off');
	});
});

describe('BrnSwitch, Base UI SwitchRoot: Field', () => {
	it('[data-touched] [sw-50]', async () => {
		await render(`<brn-switch />`, { imports });
		const button = screen.getByRole('switch');
		expect(button).not.toHaveAttribute('data-touched');
		fireEvent.focusIn(button);
		fireEvent.focusOut(button);
		expect(button).toHaveAttribute('data-touched', '');
	});

	it('[data-dirty] [sw-51]', async () => {
		await render(`<brn-switch />`, { imports });
		const button = screen.getByRole('switch');
		expect(button).not.toHaveAttribute('data-dirty');
		fireEvent.click(button);
		expect(button).toHaveAttribute('data-dirty', '');
		fireEvent.click(button);
		expect(button).not.toHaveAttribute('data-dirty');
	});

	describe('[data-filled]', () => {
		it('adds [data-filled] attribute when checked after being initially unchecked [sw-52]', async () => {
			await render(`<brn-switch />`, { imports });
			const button = screen.getByRole('switch');
			expect(button).not.toHaveAttribute('data-filled');
			fireEvent.click(button);
			expect(button).toHaveAttribute('data-filled', '');
			fireEvent.click(button);
			expect(button).not.toHaveAttribute('data-filled');
		});

		it('removes [data-filled] attribute when unchecked after being initially checked [sw-54]', async () => {
			await render(`<brn-switch defaultChecked />`, { imports });
			const button = screen.getByRole('switch');
			expect(button).toHaveAttribute('data-filled');
			fireEvent.click(button);
			expect(button).not.toHaveAttribute('data-filled');
		});
	});

	it('[data-focused] [sw-55]', async () => {
		await render(`<brn-switch />`, { imports });
		const button = screen.getByRole('switch');
		expect(button).not.toHaveAttribute('data-focused');
		button.focus();
		await expect.element(button).toHaveAttribute('data-focused', '');
		button.blur();
		await expect.element(button).not.toHaveAttribute('data-focused');
	});

	it('does not set [data-focused] when disabled [sw-56]', async () => {
		await render(`<brn-switch disabled />`, { imports });
		const button = screen.getByRole('switch');
		fireEvent.focusIn(button);
		button.focus();
		expect(button).not.toHaveAttribute('data-focused');
		expect(button).not.toHaveAttribute('data-touched');
	});

	it('is removed when the focused switch becomes disabled [sw-57]', async () => {
		const view = await render(`<brn-switch [disabled]="disabled" />`, {
			imports,
			componentProperties: { disabled: false },
		});
		const button = screen.getByRole('switch');
		button.focus();
		await expect.element(button).toHaveAttribute('data-focused', '');
		await view.rerender({ componentProperties: { disabled: true } });
		expect(button).not.toHaveAttribute('data-focused');
		expect(button).not.toHaveAttribute('data-touched');
	});

	it('Field.Description [sw-68, old-sw-7]', async () => {
		const view = await render(
			`<div brnField>
				<brn-switch aria-label="switch" aria-describedby="consumer-hint field-hint" />
				<p id="consumer-hint">Consumer hint</p>
				<p id="field-hint">Field hint</p>
				<p id="field-error">Field error</p>
			</div>`,
			{ imports: [BrnField, BrnSwitchImports] },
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
});
