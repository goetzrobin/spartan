import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { fireEvent, render, screen } from '@testing-library/angular';
import {
	BRN_FORM_CONTROL,
	BRN_FORM_CONTROL_GOVERNOR,
	BrnFormControl,
	type BrnFormControlChangeDetails,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	BrnFormControlInput,
	type BrnFormControlRef,
	type BrnFormControlSettle,
	provideBrnFormControl,
} from '../index';

@Component({
	selector: 'brn-test-choice',
	imports: [BrnFormControlInput],
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-choice-',
			equalProposal: 'refused',
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => a === b,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnFormControl,
			inputs: ['value', 'defaultValue', 'disabled', 'readonly', 'required', 'id', 'name', 'form'],
			outputs: ['valueChange', 'valueChangeDetails', 'touched'],
		},
	],
	host: {
		'[attr.data-touched]': 'control.touched() ? "" : null',
		'[attr.data-dirty]': 'control.dirty() ? "" : null',
		'[attr.data-focused]': 'control.focused() ? "" : null',
		'[attr.data-invalid]': 'control.invalid() ? "" : null',
		'[attr.data-disabled]': 'control.disabled() ? "" : null',
	},
	template: `
		<button
			type="button"
			data-testid="yes"
			[id]="control.controlId()"
			(click)="control.propose('yes', 'input-change', $event)"
		>
			{{ control.value() }}
		</button>
		<button type="button" data-testid="no" (click)="control.propose('no', 'keyboard', $event)">no</button>
		<input brnFormControlInput type="text" data-testid="native" [value]="control.value()" />
	`,
})
class TestChoice {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
}

const imports = [TestChoice];

const governorValue = signal('start');
const governorLocked = signal(false);
const governorTakes = signal(true);
const governorAsked: (readonly [string, BrnFormControlChangeReason, string | null])[] = [];
const governorTold: string[] = [];

@Component({
	selector: 'brn-test-governed',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-governed-',
			equalProposal: 'refused',
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => a === b,
		}),
		{
			provide: BRN_FORM_CONTROL_GOVERNOR,
			useValue: {
				governance: computed(() => ({ kind: 'governed', value: governorValue(), locked: governorLocked() })),
				propose: (
					value: string,
					reason: BrnFormControlChangeReason,
					cause: Event | null,
					settle: BrnFormControlSettle,
				) => {
					governorAsked.push([value, reason, cause === null ? null : cause.type]);
					settle(governorTakes() ? 'emitted' : 'refused');
				},
				valueChanged: (value: string) => {
					governorTold.push(`value ${value}`);
				},
				formWritten: () => undefined,
				disabledChanged: (disabled: boolean) => {
					governorTold.push(`disabled ${String(disabled)}`);
				},
			} satisfies BrnFormControlGovernor<string>,
		},
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{ directive: BrnFormControl, inputs: ['value', 'disabled'], outputs: ['valueChange', 'valueChangeDetails'] },
	],
	host: { '[attr.data-disabled]': 'control.disabled() ? "" : null' },
	template: `
		<button type="button" (click)="control.propose('yes', 'input-paste', $event)">{{ control.value() }}</button>
	`,
})
class TestGoverned {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
}

function host(): HTMLElement {
	const element = document.querySelector<HTMLElement>('brn-test-choice');
	if (element === null) throw new Error('no brn-test-choice');
	return element;
}

describe('BrnFormControl', () => {
	describe('governed by another control', () => {
		beforeEach(() => {
			governorValue.set('start');
			governorLocked.set(false);
			governorTakes.set(true);
			governorAsked.length = 0;
			governorTold.length = 0;
		});

		it('does not announce a change its governor vetoed', async () => {
			governorTakes.set(false);
			const order: string[] = [];
			await render(
				`<brn-test-governed (valueChangeDetails)="order.push('details ' + $event.value)" (valueChange)="order.push('change ' + $event)" />`,
				{ imports: [TestGoverned], componentProperties: { order } },
			);
			fireEvent.click(screen.getByRole('button'));
			expect(order).toEqual(['details yes']);
			expect(governorAsked).toEqual([['yes', 'input-paste', 'click']]);
		});

		it('shows the value of its governor, whatever its own input says', async () => {
			const view = await render(`<brn-test-governed value="own" />`, { imports: [TestGoverned] });
			expect(screen.getByRole('button')).toHaveTextContent('start');
			governorValue.set('moved');
			await view.fixture.whenStable();
			expect(screen.getByRole('button')).toHaveTextContent('moved');
		});

		it('asks its own listeners first and then hands the change to the governor', async () => {
			const order: string[] = [];
			await render(
				`<brn-test-governed (valueChangeDetails)="order.push('details ' + $event.value)" (valueChange)="order.push('change ' + $event)" />`,
				{ imports: [TestGoverned], componentProperties: { order } },
			);
			fireEvent.click(screen.getByRole('button'));
			expect(order).toEqual(['details yes', 'change yes']);
			expect(governorAsked).toEqual([['yes', 'input-paste', 'click']]);
			expect(screen.getByRole('button')).toHaveTextContent('start');
		});

		it('does not reach the governor when a listener cancels', async () => {
			const valueChange = vi.fn();
			await render(`<brn-test-governed (valueChangeDetails)="$event.cancel()" (valueChange)="valueChange($event)" />`, {
				imports: [TestGoverned],
				componentProperties: { valueChange },
			});
			fireEvent.click(screen.getByRole('button'));
			expect(governorAsked).toEqual([]);
			expect(valueChange).not.toHaveBeenCalled();
		});

		it('is disabled while its governor is, and proposes nothing then', async () => {
			const view = await render(`<brn-test-governed />`, { imports: [TestGoverned] });
			const control = view.fixture.debugElement.query(By.directive(TestGoverned)).componentInstance.control;
			control.governorDisabledChanged(true);
			await view.fixture.whenStable();
			expect(document.querySelector('brn-test-governed')).toHaveAttribute('data-disabled');
			fireEvent.click(screen.getByRole('button'));
			expect(governorAsked).toEqual([]);
			control.governorDisabledChanged(false);
			await view.fixture.whenStable();
			expect(document.querySelector('brn-test-governed')).not.toHaveAttribute('data-disabled');
		});

		it('tells its governor when its own value or its disabled state changed, once per change', async () => {
			const view = await render(`<brn-test-governed [value]="value" [disabled]="disabled" />`, {
				imports: [TestGoverned],
				componentProperties: { value: 'one', disabled: false },
			});
			expect(governorTold).toEqual(['value one']);
			await view.rerender({ componentProperties: { value: 'one', disabled: true } });
			expect(governorTold).toEqual(['value one', 'disabled true']);
			await view.rerender({ componentProperties: { value: 'two', disabled: true } });
			expect(governorTold).toEqual(['value one', 'disabled true', 'value two']);
		});
	});

	describe('governed and locked', () => {
		it('proposes nothing while its governor locks the value, without being disabled', async () => {
			governorValue.set('start');
			governorLocked.set(true);
			governorAsked.length = 0;
			const valueChangeDetails = vi.fn();
			await render(`<brn-test-governed (valueChangeDetails)="valueChangeDetails($event)" />`, {
				imports: [TestGoverned],
				componentProperties: { valueChangeDetails },
			});
			fireEvent.click(screen.getByRole('button'));
			expect(valueChangeDetails).not.toHaveBeenCalled();
			expect(governorAsked).toEqual([]);
			expect(document.querySelector('brn-test-governed')).not.toHaveAttribute('data-disabled');
			governorLocked.set(false);
		});
	});

	describe('controlled and uncontrolled', () => {
		it('starts from the default value and takes a proposed change itself', async () => {
			const valueChange = vi.fn();
			await render(`<brn-test-choice defaultValue="maybe" (valueChange)="valueChange($event)" />`, {
				imports,
				componentProperties: { valueChange },
			});
			expect(screen.getByTestId('yes')).toHaveTextContent('maybe');
			fireEvent.click(screen.getByTestId('yes'));
			expect(screen.getByTestId('yes')).toHaveTextContent('yes');
			expect(valueChange.mock.calls).toEqual([['yes']]);
		});

		it('ignores a default that changes after the first render', async () => {
			const view = await render(`<brn-test-choice [defaultValue]="start" />`, {
				imports,
				componentProperties: { start: 'maybe' },
			});
			await view.rerender({ componentProperties: { start: 'later' } });
			expect(screen.getByTestId('yes')).toHaveTextContent('maybe');
		});

		it('announces a change of a controlled value and waits for the input to bring it', async () => {
			const valueChange = vi.fn();
			const view = await render(`<brn-test-choice [value]="value" (valueChange)="valueChange($event)" />`, {
				imports,
				componentProperties: { value: 'no', valueChange },
			});
			fireEvent.click(screen.getByTestId('yes'));
			expect(valueChange.mock.calls).toEqual([['yes']]);
			expect(screen.getByTestId('yes')).toHaveTextContent('no');
			await view.rerender({ componentProperties: { value: 'yes', valueChange } });
			expect(screen.getByTestId('yes')).toHaveTextContent('yes');
		});

		it('does not announce a proposal of the value it already has', async () => {
			const valueChange = vi.fn();
			await render(`<brn-test-choice defaultValue="yes" (valueChange)="valueChange($event)" />`, {
				imports,
				componentProperties: { valueChange },
			});
			fireEvent.click(screen.getByTestId('yes'));
			expect(valueChange).not.toHaveBeenCalled();
		});

		it('gives the details the value, the reason, the DOM event and a cancel that stops the change', async () => {
			const valueChange = vi.fn();
			const seen: BrnFormControlChangeDetails<string>[] = [];
			const details = (change: BrnFormControlChangeDetails<string>) => {
				seen.push(change);
				change.cancel();
			};
			await render(`<brn-test-choice (valueChangeDetails)="details($event)" (valueChange)="valueChange($event)" />`, {
				imports,
				componentProperties: { details, valueChange },
			});
			fireEvent.click(screen.getByTestId('yes'));
			expect(seen).toHaveLength(1);
			expect(seen[0]?.value).toBe('yes');
			expect(seen[0]?.reason).toBe('input-change');
			expect(seen[0]?.event).toBeInstanceOf(MouseEvent);
			expect(valueChange).not.toHaveBeenCalled();
			expect(screen.getByTestId('yes')).toHaveTextContent('');
		});

		it('announces a proposal made inside a change handler as its own change, after the first', async () => {
			const order: string[] = [];
			const view = await render(
				`<brn-test-choice
					(valueChangeDetails)="details($event)"
					(valueChange)="order.push('change ' + $event)"
				/>`,
				{
					imports,
					componentProperties: {
						order,
						details: (change: BrnFormControlChangeDetails<string>) => {
							order.push(`details ${change.value}`);
							if (change.value === 'yes') control().propose('no', 'none', null);
						},
					},
				},
			);
			function control(): BrnFormControlRef<string> {
				return view.fixture.debugElement
					.query((node) => node.name === 'brn-test-choice')
					.injector.get(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
			}
			fireEvent.click(screen.getByTestId('yes'));
			expect(order).toEqual(['details yes', 'change yes', 'details no', 'change no']);
			expect(screen.getByTestId('yes')).toHaveTextContent('no');
		});

		it('reads an undefined id and a null id as not set, and uses its generated id', async () => {
			const view = await render(`<brn-test-choice [id]="id" />`, {
				imports,
				componentProperties: { id: 'own' as string | null | undefined },
			});
			const control = view.fixture.debugElement
				.query((node) => node.name === 'brn-test-choice')
				.injector.get(BrnFormControl);
			expect([control.id(), control.controlId()]).toEqual(['own', 'own']);
			for (const id of [undefined, null]) {
				await view.rerender({ componentProperties: { id } });
				expect(control.id()).toBeUndefined();
				expect(control.controlId()).toMatch(/^brn-test-choice-/);
			}
		});

		it('gives a change that no browser event caused an event of its own', async () => {
			const seen: BrnFormControlChangeDetails<string>[] = [];
			const view = await render(`<brn-test-choice (valueChangeDetails)="seen.push($event)" />`, {
				imports,
				componentProperties: { seen },
			});
			const control = view.fixture.debugElement
				.query((node) => node.name === 'brn-test-choice')
				.injector.get(BRN_FORM_CONTROL);
			control.propose('no', 'keyboard', null);
			expect(seen.map((change) => [change.value, change.reason, change.event.type])).toEqual([
				['no', 'keyboard', 'brn'],
			]);
		});

		it('ignores a cancel that is called after the change was applied', async () => {
			const seen: BrnFormControlChangeDetails<string>[] = [];
			const view = await render(`<brn-test-choice (valueChangeDetails)="seen.push($event)" />`, {
				imports,
				componentProperties: { seen },
			});
			fireEvent.click(screen.getByTestId('yes'));
			seen[0]?.cancel();
			view.detectChanges();
			expect(screen.getByTestId('yes')).toHaveTextContent('yes');
		});
	});

	describe('disabled and readonly', () => {
		it('ignores proposals while disabled and marks nothing as touched', async () => {
			const valueChange = vi.fn();
			await render(`<brn-test-choice disabled (valueChange)="valueChange($event)" />`, {
				imports,
				componentProperties: { valueChange },
			});
			fireEvent.click(screen.getByTestId('yes'));
			fireEvent.focusIn(screen.getByTestId('yes'));
			fireEvent.focusOut(screen.getByTestId('yes'));
			expect(valueChange).not.toHaveBeenCalled();
			expect(host()).toHaveAttribute('data-disabled', '');
			expect(host()).not.toHaveAttribute('data-touched');
		});

		it('ignores proposals while readonly, and still gets touched', async () => {
			const valueChange = vi.fn();
			await render(`<brn-test-choice readonly (valueChange)="valueChange($event)" />`, {
				imports,
				componentProperties: { valueChange },
			});
			fireEvent.click(screen.getByTestId('yes'));
			fireEvent.focusIn(screen.getByTestId('yes'));
			fireEvent.focusOut(screen.getByTestId('yes'));
			expect(valueChange).not.toHaveBeenCalled();
			expect(host()).toHaveAttribute('data-touched', '');
		});
	});

	describe('focus', () => {
		it('is not touched by a blur that follows no focus', async () => {
			const touched = vi.fn();
			await render(`<brn-test-choice (touched)="touched()" />`, { imports, componentProperties: { touched } });
			fireEvent.focusOut(screen.getByTestId('yes'));
			expect(host()).not.toHaveAttribute('data-touched');
			expect(touched).not.toHaveBeenCalled();
		});

		it('is focused while focus is anywhere inside, and touched once focus leaves the control', async () => {
			const touched = vi.fn();
			await render(`<brn-test-choice (touched)="touched()" /><button type="button">outside</button>`, {
				imports,
				componentProperties: { touched },
			});
			screen.getByTestId('yes').focus();
			await expect.element(host()).toHaveAttribute('data-focused', '');
			screen.getByTestId('no').focus();
			await expect.element(screen.getByTestId('no')).toHaveFocus();
			expect(host()).toHaveAttribute('data-focused', '');
			expect(host()).not.toHaveAttribute('data-touched');
			expect(touched).not.toHaveBeenCalled();

			screen.getByText('outside').focus();
			await expect.element(host()).not.toHaveAttribute('data-focused');
			expect(host()).toHaveAttribute('data-touched', '');
			expect(touched).toHaveBeenCalledTimes(1);
		});
	});

	describe('Angular forms', () => {
		it('takes the value a form writes without reporting it back, and reports a user change once', async () => {
			const control = new FormControl('no');
			const changes = vi.fn();
			control.valueChanges.subscribe(changes);
			const view = await render(`<brn-test-choice [formControl]="control" />`, {
				imports: [TestChoice, ReactiveFormsModule],
				componentProperties: { control },
			});
			expect(screen.getByTestId('yes')).toHaveTextContent('no');
			control.setValue('maybe');
			view.detectChanges();
			expect(screen.getByTestId('yes')).toHaveTextContent('maybe');
			expect(changes.mock.calls).toEqual([['maybe']]);

			fireEvent.click(screen.getByTestId('yes'));
			expect(control.value).toBe('yes');
			expect(changes.mock.calls).toEqual([['maybe'], ['yes']]);
			expect(control.dirty).toBe(true);
			expect(host()).toHaveAttribute('data-dirty', '');
		});

		it('is disabled by the form, and by the input, until both enable it', async () => {
			const control = new FormControl({ value: 'no', disabled: true });
			const view = await render(`<brn-test-choice [disabled]="off" [formControl]="control" />`, {
				imports: [TestChoice, ReactiveFormsModule],
				componentProperties: { control, off: true },
			});
			expect(host()).toHaveAttribute('data-disabled', '');
			control.enable();
			view.detectChanges();
			expect(host()).toHaveAttribute('data-disabled', '');
			await view.rerender({ componentProperties: { control, off: false } });
			expect(host()).not.toHaveAttribute('data-disabled');
			fireEvent.click(screen.getByTestId('yes'));
			expect(control.value).toBe('yes');
		});

		it('tells the form it was touched when focus leaves, and shows the form state', async () => {
			const control = new FormControl('', { validators: [Validators.required] });
			const view = await render(`<brn-test-choice [formControl]="control" />`, {
				imports: [TestChoice, ReactiveFormsModule],
				componentProperties: { control },
			});
			expect(host()).not.toHaveAttribute('data-invalid');
			fireEvent.focusIn(screen.getByTestId('yes'));
			fireEvent.focusOut(screen.getByTestId('yes'));
			view.detectChanges();
			expect(control.touched).toBe(true);
			await expect.element(host()).toHaveAttribute('data-invalid', '');
			expect(host()).toHaveAttribute('data-touched', '');
		});

		it('shows a touched state the form sets itself', async () => {
			const control = new FormControl('');
			const view = await render(`<brn-test-choice [formControl]="control" />`, {
				imports: [TestChoice, ReactiveFormsModule],
				componentProperties: { control },
			});
			control.markAsTouched();
			view.detectChanges();
			await expect.element(host()).toHaveAttribute('data-touched', '');
		});

		it('is no longer touched or dirty once the form is reset', async () => {
			const control = new FormControl('no');
			const view = await render(`<brn-test-choice [formControl]="control" />`, {
				imports: [TestChoice, ReactiveFormsModule],
				componentProperties: { control },
			});
			fireEvent.click(screen.getByTestId('yes'));
			fireEvent.focusIn(screen.getByTestId('yes'));
			fireEvent.focusOut(screen.getByTestId('yes'));
			view.detectChanges();
			await expect.element(host()).toHaveAttribute('data-touched', '');
			await expect.element(host()).toHaveAttribute('data-dirty', '');
			control.reset('no');
			view.detectChanges();
			await expect.element(host()).not.toHaveAttribute('data-touched');
			await expect.element(host()).not.toHaveAttribute('data-dirty');
		});

		it('joins a template-driven form', async () => {
			const view = await render(`<brn-test-choice [(ngModel)]="value" />`, {
				imports: [TestChoice, FormsModule],
				componentProperties: { value: 'no' },
			});
			await view.fixture.whenStable();
			view.detectChanges();
			expect(screen.getByTestId('yes')).toHaveTextContent('no');
			fireEvent.click(screen.getByTestId('yes'));
			expect(view.fixture.componentInstance.value).toBe('yes');
		});
	});

	describe('dirty without a form', () => {
		it('is dirty while the value differs from the value it started with', async () => {
			await render(`<brn-test-choice defaultValue="no" />`, { imports });
			expect(host()).not.toHaveAttribute('data-dirty');
			fireEvent.click(screen.getByTestId('yes'));
			expect(host()).toHaveAttribute('data-dirty', '');
			fireEvent.click(screen.getByTestId('no'));
			expect(host()).not.toHaveAttribute('data-dirty');
		});
	});

	describe('the native input', () => {
		it('carries the name, form, disabled and required of the control and is hidden from everyone', async () => {
			const view = await render(`<brn-test-choice name="choice" form="outer" required [disabled]="off" />`, {
				imports,
				componentProperties: { off: false },
			});
			const native = screen.getByTestId<HTMLInputElement>('native');
			expect(native).toHaveAttribute('name', 'choice');
			expect(native).toHaveAttribute('form', 'outer');
			expect(native).toHaveAttribute('aria-hidden', 'true');
			expect(native).toHaveAttribute('tabindex', '-1');
			expect(native.required).toBe(true);
			expect(native.disabled).toBe(false);
			expect(getComputedStyle(native).position).toBe('absolute');
			expect(native.getBoundingClientRect().width).toBe(1);

			await view.rerender({ componentProperties: { off: true } });
			expect(native.disabled).toBe(true);
		});

		it('has no name or form attribute when the control has none', async () => {
			await render(`<brn-test-choice />`, { imports });
			expect(screen.getByTestId('native')).not.toHaveAttribute('name');
			expect(screen.getByTestId('native')).not.toHaveAttribute('form');
		});
	});

	describe('label', () => {
		it('finds a wrapping label, gives it an id and marks it with the disabled state', async () => {
			const view = await render(`<label data-testid="label">Choice <brn-test-choice [disabled]="off" /></label>`, {
				imports,
				componentProperties: { off: false },
			});
			const label = screen.getByTestId('label');
			const control = view.fixture.debugElement
				.query((node) => node.name === 'brn-test-choice')
				.injector.get(BRN_FORM_CONTROL);
			expect(label.id).toBe(`${control.controlId()}-label`);
			expect(control.labelId()).toBe(label.id);
			expect(label).toHaveAttribute('data-disabled', 'false');
			await view.rerender({ componentProperties: { off: true } });
			expect(label).toHaveAttribute('data-disabled', 'true');
		});

		it('finds a label by for, keeps the id it has, and follows a changed id', async () => {
			const view = await render(
				`<label id="first" for="a">A</label><label for="b">B</label><brn-test-choice [id]="id" />`,
				{ imports, componentProperties: { id: 'a' } },
			);
			const control = view.fixture.debugElement
				.query((node) => node.name === 'brn-test-choice')
				.injector.get(BRN_FORM_CONTROL);
			expect(control.labelId()).toBe('first');
			expect(screen.getByText('A')).toHaveAttribute('data-disabled', 'false');
			await view.rerender({ componentProperties: { id: 'b' } });
			await vi.waitFor(() => expect(control.labelId()).toBe('b-label'));
			expect(screen.getByText('B').id).toBe('b-label');
			expect(screen.getByText('B')).toHaveAttribute('data-disabled', 'false');
		});

		it('follows a changed id when the label comes after the control and its for is bound', async () => {
			const view = await render(
				`<brn-test-choice [id]="id" /><label data-testid="label" [attr.for]="id">Choice</label>`,
				{ imports, componentProperties: { id: 'a' } },
			);
			const control = view.fixture.debugElement
				.query((node) => node.name === 'brn-test-choice')
				.injector.get(BRN_FORM_CONTROL);
			expect(control.labelId()).toBe('a-label');
			await view.rerender({ componentProperties: { id: 'b' } });
			await view.fixture.whenStable();
			await vi.waitFor(() => expect(screen.getByTestId('label')).toHaveAttribute('for', 'b'));
			expect(control.labelId()).toBe('a-label');
			expect(screen.getByTestId('label')).toHaveAttribute('for', 'b');
			expect(screen.getByTestId('label')).toHaveAttribute('data-disabled', 'false');
		});

		it('takes its mark off a label it no longer belongs to, and keeps an id the label had', async () => {
			const view = await render(
				`<label id="first" for="a">A</label><label for="b">B</label><brn-test-choice [id]="id" />`,
				{ imports, componentProperties: { id: 'a' } },
			);
			await view.rerender({ componentProperties: { id: 'b' } });
			await vi.waitFor(() => expect(screen.getByText('A')).not.toHaveAttribute('data-disabled'));
			expect(screen.getByText('A').id).toBe('first');
			await view.rerender({ componentProperties: { id: 'a' } });
			await vi.waitFor(() => expect(screen.getByText('B')).not.toHaveAttribute('data-disabled'));
			expect(screen.getByText('B')).not.toHaveAttribute('id');
			expect(screen.getByText('A')).toHaveAttribute('data-disabled', 'false');
		});

		it('takes the id it generated and its mark off the label when the control is destroyed', async () => {
			const view = await render(
				`<label data-testid="label" for="a">A</label>@if (shown) {<brn-test-choice id="a" />}`,
				{ imports, componentProperties: { shown: true } },
			);
			const label = screen.getByTestId('label');
			expect(label.id).toBe('a-label');
			expect(label).toHaveAttribute('data-disabled', 'false');
			await view.rerender({ componentProperties: { shown: false } });
			expect(label).not.toHaveAttribute('id');
			expect(label).not.toHaveAttribute('data-disabled');
		});

		it('generates an id from the prefix of the control when none is given', async () => {
			await render(`<brn-test-choice />`, { imports });
			expect(screen.getByTestId('yes').id).toMatch(/^brn-test-choice-/);
		});
	});
});
