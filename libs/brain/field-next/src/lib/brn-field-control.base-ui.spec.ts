import { ChangeDetectionStrategy, Component, Directive, ElementRef, inject, type OnInit, signal } from '@angular/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import { BrnFieldImports } from '../index';
import type { BrnFieldControlChangeDetails } from './brn-field-control';

@Directive({ selector: '[brnTestAutoFocus]' })
class AutoFocus implements OnInit {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	ngOnInit(): void {
		this._element.focus();
	}
}

const imports = [...BrnFieldImports];

function change(control: HTMLElement, value: string): void {
	fireEvent.input(control, { target: { value } });
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root" [validationMode]="mode" [validate]="validate">
			<input
				brnFieldControl
				[required]="required"
				[value]="value()"
				(valueChange)="value.set($event)"
				(blur)="blurred()"
			/>
			<button type="button" (click)="value.set('external')">set</button>
			<div brnFieldError data-testid="error"></div>
			<div brnFieldError match="valueMissing" data-testid="required-error">Required</div>
		</div>
	`,
})
class Controlled {
	public readonly value = signal('');
	public mode: 'onSubmit' | 'onBlur' | 'onChange' = 'onChange';
	public required = false;
	public validate: (value: unknown) => string | null | Promise<string | null> = () => null;
	public blurred: () => void = () => undefined;
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			<input brnFieldControl [value]="value()" (valueChange)="value.set(toNumber($event))" />
		</div>
	`,
})
class NumericControlled {
	public readonly value = signal(5);

	public toNumber(value: string): number {
		return Number(value);
	}
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			@if (empty()) {
				<input brnFieldControl [value]="''" />
			} @else {
				<input brnFieldControl [value]="'value'" />
			}
			<button type="button" (click)="empty.set(true)">clear</button>
		</div>
	`,
})
class ControlledRemount {
	public readonly empty = signal(false);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			@if (empty()) {
				<input brnFieldControl value="" />
			} @else {
				<input brnFieldControl value="value" />
			}
			<button type="button" (click)="empty.set(true)">clear</button>
		</div>
	`,
})
class UncontrolledRemount {
	public readonly empty = signal(false);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root">
			<label brnFieldLabel data-testid="label">Name</label>
			@if (firstMounted()) {
				<input brnFieldControl data-testid="first" [disabled]="firstDisabled()" />
			}
		</div>
		<button type="button" data-testid="outside">outside</button>
	`,
})
class Controls {
	public readonly firstMounted = signal(true);
	public readonly firstDisabled = signal(false);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="root" [disabled]="disabled()">
			<input brnFieldControl data-testid="control" />
		</div>
	`,
})
class DisabledRoot {
	public readonly disabled = signal(false);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<label brnFieldLabel data-testid="label">Label</label>
			@for (key of [controlKey()]; track key) {
				<input brnFieldControl [id]="key" />
			}
		</div>
		<button (click)="controlKey.set('b')">swap</button>
	`,
})
class Swapped {
	public readonly controlKey = signal('a');
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm (keydown)="value.set('')">
			<div brnField [validate]="validate">
				<input brnFieldControl [value]="value()" (valueChange)="value.set($event)" />
			</div>
			<input />
		</form>
	`,
})
class LatestOnEnter {
	public readonly value = signal('a');
	public readonly validate = vi.fn((_value: unknown) => null);
}

describe('BrnFieldControl, Base UI FieldControl', () => {
	describe('Field integration', () => {
		it('is labeled by Field.Label [fld-2]', async () => {
			await render(
				`<div brnField>
					<label brnFieldLabel>Label</label>
					<input brnFieldControl />
				</div>`,
				{ imports },
			);
			const input = document.querySelector('input') as HTMLInputElement;
			expect(input.id).not.toBe('');
			expect(screen.getByText('Label')).toHaveAttribute('for', input.id);
		});

		it('reflects the focused, filled, dirty and touched state [fld-2]', async () => {
			const view = await render(`<div brnField><input brnFieldControl data-testid="control" /></div>`, { imports });
			const input = screen.getByTestId('control');
			expect(input).not.toHaveAttribute('data-focused');
			expect(input).not.toHaveAttribute('data-filled');
			expect(input).not.toHaveAttribute('data-dirty');
			input.focus();
			await view.fixture.whenStable();
			expect(input).toHaveAttribute('data-focused');
			change(input, 'a');
			expect(input).toHaveAttribute('data-filled');
			expect(input).toHaveAttribute('data-dirty');
			expect(input).not.toHaveAttribute('data-touched');
			input.blur();
			await view.fixture.whenStable();
			expect(input).not.toHaveAttribute('data-focused');
			expect(input).toHaveAttribute('data-touched');
		});

		it('is focused when it mounts with autoFocus [fld-2]', async () => {
			const view = await render(
				`<div brnField><input brnFieldControl brnTestAutoFocus data-testid="control" /></div>`,
				{
					imports: [...BrnFieldImports, AutoFocus],
				},
			);
			await view.fixture.whenStable();
			expect(screen.getByTestId('control')).toHaveFocus();
			expect(screen.getByTestId('control')).toHaveAttribute('data-focused');
		});

		it('reflects the validity [fld-2]', async () => {
			await render(
				`<div brnField validationMode="onChange"><input brnFieldControl required data-testid="control" /></div>`,
				{ imports },
			);
			const input = screen.getByTestId('control');
			change(input, 'a');
			expect(input).toHaveAttribute('data-valid');
			change(input, '');
			expect(input).toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('data-valid');
		});

		it('calls onValueChange with the new value [fld-2]', async () => {
			const onValueChange = vi.fn();
			await render(`<div brnField><input brnFieldControl (valueChange)="onValueChange($event)" /></div>`, {
				imports,
				componentProperties: { onValueChange },
			});
			change(document.querySelector('input') as HTMLInputElement, 'a');
			expect(onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe('a');
		});

		it('is disabled by Field.Root [fld-2]', async () => {
			await render(`<div brnField disabled><input brnFieldControl data-testid="control" /></div>`, { imports });
			const input = screen.getByTestId('control');
			expect(input).toBeDisabled();
			expect(input).toHaveAttribute('data-disabled');
		});
	});

	it('validates once when changed by the user [fld-5]', async () => {
		const validate = vi.fn();
		await render(`<div brnField validationMode="onChange" [validate]="validate"><input brnFieldControl /></div>`, {
			imports,
			componentProperties: { validate },
		});
		change(screen.getByRole('textbox'), 'a');
		expect(validate).toHaveBeenCalledTimes(1);
		expect(validate.mock.lastCall?.[0]).toBe('a');
	});

	it('validates once when a controlled value is changed by the user [fld-6]', async () => {
		const validate = vi.fn(() => null);
		const view = await render(Controlled, { componentProperties: { validate } });
		change(screen.getByRole('textbox'), 'a');
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.value()).toBe('a');
		expect(validate).toHaveBeenCalledTimes(1);
	});

	it('clears dirty state when a numeric controlled value returns to its initial value [fld-7]', async () => {
		const view = await render(NumericControlled);
		const root = screen.getByTestId('root');
		const control = screen.getByRole('textbox');
		expect(control).toHaveValue('5');
		expect(root).not.toHaveAttribute('data-dirty');
		change(control, '56');
		await view.fixture.whenStable();
		expect(root).toHaveAttribute('data-dirty', '');
		change(control, '5');
		await view.fixture.whenStable();
		expect(root).not.toHaveAttribute('data-dirty');
	});

	it('syncs state and validates when the controlled value changes programmatically [fld-8]', async () => {
		const validate = vi.fn((_value: unknown) => null);
		const view = await render(Controlled, { componentProperties: { validate } });
		fireEvent.click(screen.getByRole('button'));
		await view.fixture.whenStable();
		const root = screen.getByTestId('root');
		expect(screen.getByRole('textbox')).toHaveValue('external');
		expect(root).toHaveAttribute('data-filled', '');
		expect(root).toHaveAttribute('data-dirty', '');
		expect(validate).toHaveBeenCalledTimes(1);
		expect(validate.mock.lastCall?.[0]).toBe('external');
	});

	it('validates the final controlled value when it is normalized on blur [fld-9]', async () => {
		const validate = vi.fn((value: unknown) => (String(value).includes('@') ? null : 'Invalid email'));
		const view = await render(Controlled, { componentProperties: { validate, mode: 'onBlur' } });
		const host = view.fixture.componentInstance;
		host.blurred = () => host.value.update((current) => current.trim());
		const control = screen.getByRole('textbox');
		change(control, 'foo ');
		fireEvent.blur(control);
		await view.fixture.whenStable();
		expect(validate.mock.lastCall?.[0]).toBe('foo');
		expect(screen.getByText('Invalid email')).toBeInTheDocument();
	});

	it('keeps the final async validation when a controlled value is normalized on blur [fld-10]', async () => {
		const resolvers: Record<string, (value: string | null) => void> = {};
		const validate = vi.fn(
			(value: unknown) =>
				new Promise<string | null>((resolve) => {
					resolvers[String(value)] = resolve;
				}),
		);
		const view = await render(Controlled, { componentProperties: { validate, mode: 'onBlur' } });
		const host = view.fixture.componentInstance;
		host.blurred = () => host.value.update((current) => current.trim());
		const control = screen.getByRole('textbox');
		change(control, 'foo ');
		fireEvent.blur(control);
		await view.fixture.whenStable();
		expect(validate).toHaveBeenCalledTimes(2);
		expect(validate.mock.lastCall?.[0]).toBe('foo');
		resolvers['foo']?.('Invalid email');
		await view.fixture.whenStable();
		expect(await screen.findByText('Invalid email')).toBeInTheDocument();
		resolvers['foo ']?.('Stale error');
		await view.fixture.whenStable();
		await Promise.resolve();
		view.detectChanges();
		expect(screen.getByText('Invalid email')).toBeInTheDocument();
		expect(screen.queryByText('Stale error')).toBeNull();
	});

	it('does not validate when a controlled value is reset to the initial value on blur [fld-11]', async () => {
		const view = await render(Controlled, { componentProperties: { mode: 'onBlur', required: true } });
		const host = view.fixture.componentInstance;
		host.blurred = () => host.value.set('');
		const control = screen.getByRole('textbox');
		change(control, 'foo');
		fireEvent.blur(control);
		await view.fixture.whenStable();
		expect(control).toHaveValue('');
		expect(screen.queryByText('Required')).toBeNull();
		expect(screen.getByTestId('required-error')).toHaveAttribute('hidden');
	});

	it('sets filled state on mount when the control is prefilled [fld-12]', async () => {
		await render(`<div brnField data-testid="root"><input brnFieldControl value="foo" /></div>`, { imports });
		expect(screen.getByTestId('root')).toHaveAttribute('data-filled', '');
	});

	it('does not set filled state on mount for an empty controlled value [fld-13]', async () => {
		await render(`<div brnField data-testid="root"><input brnFieldControl [value]="''" /></div>`, { imports });
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-filled');
	});

	it('clears filled state when a controlled control remounts empty [fld-14]', async () => {
		const view = await render(ControlledRemount);
		const root = screen.getByTestId('root');
		expect(root).toHaveAttribute('data-filled', '');
		fireEvent.click(screen.getByRole('button'));
		await view.fixture.whenStable();
		expect(screen.getByRole('textbox')).toHaveValue('');
		expect(root).not.toHaveAttribute('data-filled');
	});

	it('clears filled state when an uncontrolled control remounts empty [fld-15]', async () => {
		const view = await render(UncontrolledRemount);
		const root = screen.getByTestId('root');
		expect(root).toHaveAttribute('data-filled', '');
		fireEvent.click(screen.getByRole('button'));
		await view.fixture.whenStable();
		expect(screen.getByRole('textbox')).toHaveValue('');
		expect(root).not.toHaveAttribute('data-filled');
	});

	it('does not validate when the change is canceled [fld-19]', async () => {
		const validate = vi.fn(() => null);
		const cancel = (details: BrnFieldControlChangeDetails) => details.cancel();
		const view = await render(
			`<div brnField validationMode="onChange" [validate]="validate">
				<input brnFieldControl (valueChangeDetails)="cancel($event)" />
			</div>`,
			{ imports, componentProperties: { validate, cancel } },
		);
		change(screen.getByRole('textbox'), 'a');
		await view.fixture.whenStable();
		expect(validate).not.toHaveBeenCalled();
	});

	it('does not clear errors or validate when change is prevented [fld-20]', async () => {
		const validate = vi.fn();
		const handleValueChange = vi.fn();
		const view = await render(
			`<form brnForm [errors]="errors">
				<div brnField name="message" validationMode="onChange" [validate]="validate">
					<input brnFieldControl (valueChange)="handleValueChange($event)" />
					<div brnFieldError data-testid="error"></div>
				</div>
			</form>`,
			{ imports, componentProperties: { validate, handleValueChange, errors: { message: 'Server error' } } },
		);
		const control = screen.getByRole<HTMLInputElement>('textbox');
		control.addEventListener('input', (event) => event.preventDefault(), { capture: true, once: true });
		fireEvent.input(control, { cancelable: true, target: { value: 'a' } });
		await view.fixture.whenStable();
		expect(handleValueChange).toHaveBeenCalledTimes(1);
		expect(validate).not.toHaveBeenCalled();
		expect(screen.getByText('Server error')).toBeInTheDocument();
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
	});

	it('validates once when Enter implicitly submits a form [fld-21]', async () => {
		const { userEvent: user } = await import('vitest/browser');
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn((event: Event) => event.preventDefault());
		const view = await render(
			`<form brnForm (submit)="handleSubmit($event)">
				<div brnField [validate]="validate"><input brnFieldControl value="a" /></div>
				<button type="submit">submit</button>
			</form>`,
			{ imports, componentProperties: { validate, handleSubmit } },
		);
		await user.type(screen.getByRole<HTMLInputElement>('textbox'), '[Enter]');
		await view.fixture.whenStable();
		expect(validate).toHaveBeenCalledTimes(1);
		expect(handleSubmit).toHaveBeenCalledTimes(1);
	});

	it('validates when Enter does not implicitly submit the form [fld-22]', async () => {
		const { userEvent: user } = await import('vitest/browser');
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn();
		const view = await render(
			`<form brnForm (submit)="handleSubmit($event)">
				<div brnField [validate]="validate"><input brnFieldControl value="a" /></div>
				<input />
			</form>`,
			{ imports, componentProperties: { validate, handleSubmit } },
		);
		await user.type(screen.getByDisplayValue<HTMLInputElement>('a'), '[Enter]');
		await view.fixture.whenStable();
		expect(validate).toHaveBeenCalledTimes(1);
		expect(handleSubmit).not.toHaveBeenCalled();
	});

	it('validates when a disabled submit button blocks implicit submission [fld-23]', async () => {
		const { userEvent: user } = await import('vitest/browser');
		const validate = vi.fn(() => null);
		const handleSubmit = vi.fn();
		const view = await render(
			`<form brnForm (submit)="handleSubmit($event)">
				<div brnField [validate]="validate"><input brnFieldControl value="a" /></div>
				<button type="submit" disabled>submit</button>
			</form>`,
			{ imports, componentProperties: { validate, handleSubmit } },
		);
		await user.type(screen.getByRole<HTMLInputElement>('textbox'), '[Enter]');
		await view.fixture.whenStable();
		expect(validate).toHaveBeenCalledTimes(1);
		expect(handleSubmit).not.toHaveBeenCalled();
	});

	it('validates the latest value when Enter does not submit the form [fld-24]', async () => {
		const view = await render(LatestOnEnter);
		const { validate } = view.fixture.componentInstance;
		const control = screen.getByDisplayValue<HTMLInputElement>('a');
		control.focus();
		fireEvent.keyDown(control, { key: 'Enter' });
		await waitFor(() => {
			expect(validate).toHaveBeenCalledTimes(1);
		});
		expect(validate.mock.lastCall?.[0]).toBe('');
	});

	it('validates when Enter is pressed outside a form [fld-25]', async () => {
		const validate = vi.fn(() => null);
		const view = await render(`<div brnField [validate]="validate"><input brnFieldControl value="a" /></div>`, {
			imports,
			componentProperties: { validate },
		});
		const control = screen.getByRole('textbox');
		control.focus();
		fireEvent.keyDown(control, { key: 'Enter' });
		await view.fixture.whenStable();
		expect(validate).toHaveBeenCalledTimes(1);
	});

	it('shows a required error when a prefilled value is cleared [fld-26]', async () => {
		await render(
			`<div brnField validationMode="onChange">
				<input brnFieldControl data-testid="control" value="value" required />
				<div brnFieldError match="valueMissing" data-testid="error">Required</div>
			</div>`,
			{ imports },
		);
		const control = screen.getByTestId('control');
		change(control, '');
		expect(control).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByText('Required')).toBeInTheDocument();
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
	});

	describe('[data-focused]', () => {
		it('is removed when the focused control becomes disabled [fld-27]', async () => {
			const view = await render(Controls);
			const control = screen.getByTestId('first');
			control.focus();
			await view.fixture.whenStable();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			expect(control).toHaveAttribute('data-focused', '');
			view.fixture.componentInstance.firstDisabled.set(true);
			await view.fixture.whenStable();
			expect(control).toBeDisabled();
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
			expect(control).not.toHaveAttribute('data-focused');
			expect(screen.getByTestId('label')).not.toHaveAttribute('data-focused');
		});

		it('is removed when the field root becomes disabled [fld-28]', async () => {
			const view = await render(DisabledRoot);
			screen.getByTestId('control').focus();
			await view.fixture.whenStable();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			view.fixture.componentInstance.disabled.set(true);
			await view.fixture.whenStable();
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
		});

		it('can be re-acquired after the control is re-enabled [fld-29]', async () => {
			const view = await render(Controls);
			const host = view.fixture.componentInstance;
			const control = screen.getByTestId('first');
			control.focus();
			await view.fixture.whenStable();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			host.firstDisabled.set(true);
			await view.fixture.whenStable();
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
			screen.getByTestId('outside').focus();
			host.firstDisabled.set(false);
			await view.fixture.whenStable();
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
			control.focus();
			await view.fixture.whenStable();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
		});

		it('is removed when the focused control unmounts [fld-30]', async () => {
			const view = await render(Controls);
			screen.getByTestId('first').focus();
			await view.fixture.whenStable();
			expect(screen.getByTestId('root')).toHaveAttribute('data-focused', '');
			view.fixture.componentInstance.firstMounted.set(false);
			await view.fixture.whenStable();
			expect(screen.queryByTestId('first')).toBeNull();
			expect(screen.getByTestId('root')).not.toHaveAttribute('data-focused');
			expect(screen.getByTestId('label')).not.toHaveAttribute('data-focused');
		});
	});

	describe('id', () => {
		it('updates the label association when the control is swapped [fld-32]', async () => {
			const view = await render(Swapped);
			expect(screen.getByRole('textbox')).toHaveAttribute('id', 'a');
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'a');
			fireEvent.click(screen.getByRole('button'));
			await view.fixture.whenStable();
			expect(screen.getByRole('textbox')).toHaveAttribute('id', 'b');
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'b');
		});
	});
});
