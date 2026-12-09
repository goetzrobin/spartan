import { By } from '@angular/platform-browser';
import { BrnField, BrnFieldA11yService } from '@spartan-ng/brain/field';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnCheckboxImports } from '../index';

const imports = [BrnCheckboxImports];

type Submitted = FormDataEntryValue | null;

function formDataSpy(name: string) {
	return vi.fn((event: SubmitEvent): Submitted => {
		event.preventDefault();
		return new FormData(event.currentTarget as HTMLFormElement).get(name);
	});
}

function submitterSpy() {
	return vi.fn((event: SubmitEvent): HTMLElement | null => {
		event.preventDefault();
		return event.submitter;
	});
}

function lastResult<Result>(spy: { mock: { results: { value: unknown }[] } }): Result | undefined {
	return spy.mock.results.at(-1)?.value as Result | undefined;
}

function hiddenInput(): HTMLInputElement {
	const input = document.querySelector<HTMLInputElement>('input[type="checkbox"]');
	if (input === null) throw new Error('no hidden input');
	return input;
}

describe('BrnCheckbox, Base UI CheckboxRoot: labels and forms', () => {
	describe('with native <label>', () => {
		it('should toggle the checkbox when a wrapping <label> is clicked [cb-37]', async () => {
			await render(`<label data-testid="label"><brn-checkbox />Toggle</label>`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(screen.getByTestId('label'));
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
		});

		it('should toggle the checkbox when a explicitly linked <label> is clicked [cb-38]', async () => {
			await render(
				`<div><label data-testid="label" for="myCheckbox">Toggle</label><brn-checkbox id="myCheckbox" /></div>`,
				{
					imports,
				},
			);
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(screen.getByTestId('label'));
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
		});

		it('should associate `id` with the native button [cb-39]', async () => {
			await render(
				`<div><label data-testid="label" for="myCheckbox">Toggle</label><brn-checkbox id="myCheckbox" /></div>`,
				{
					imports,
				},
			);
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('id', 'myCheckbox');
			expect(hiddenInput()).not.toHaveAttribute('id', 'myCheckbox');
			expect(checkbox.closest('brn-checkbox')).toHaveAttribute('id', 'myCheckbox-checkbox');
			fireEvent.click(screen.getByTestId('label'));
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
		});

		it('assigns a root id to a valueless native button in a parent checkbox group [cb-41, cb-42]', async () => {
			await render(`<div brnCheckboxGroup [allValues]="['one']"><brn-checkbox /></div>`, { imports });
			expect(screen.getByRole('checkbox').id).not.toBe('');
		});
	});

	describe('Form', () => {
		it('triggers native HTML validation on submit [cb-43]', async () => {
			const user = userEvent.setup();
			const submit = formDataSpy('test');
			const invalid = vi.fn();
			await render(
				`<form (submit)="submit($event)"><brn-checkbox name="test" required /><button type="submit">Submit</button></form>`,
				{ imports, componentProperties: { submit } },
			);
			const input = hiddenInput();
			input.addEventListener('invalid', invalid);
			expect(input.validity.valueMissing).toBe(true);
			await user.click(screen.getByText('Submit'));
			expect(invalid).toHaveBeenCalledTimes(1);
			expect(submit).not.toHaveBeenCalled();
			await user.click(screen.getByRole('checkbox'));
			expect(input.validity.valid).toBe(true);
			await user.click(screen.getByText('Submit'));
			expect(submit).toHaveBeenCalledTimes(1);
		});

		it('should include the checkbox value in form submission, matching native checkbox behavior [cb-45]', async () => {
			const user = userEvent.setup();
			const submit = formDataSpy('test-checkbox');
			await render(
				`<form (submit)="submit($event)"><brn-checkbox name="test-checkbox" /><button type="submit">Submit</button></form>`,
				{ imports, componentProperties: { submit } },
			);
			await user.click(screen.getByText('Submit'));
			expect(submit.mock.calls.length).toBe(1);
			expect(lastResult(submit)).toBe(null);
			await user.click(screen.getByRole('checkbox'));
			await user.click(screen.getByText('Submit'));
			expect(submit.mock.calls.length).toBe(2);
			expect(lastResult(submit)).toBe('on');
		});

		it('submits the form when Enter is pressed while focused [cb-46, cb-50]', async () => {
			const user = userEvent.setup();
			const submit = vi.fn((event: SubmitEvent) => {
				event.preventDefault();
				return {
					value: new FormData(event.currentTarget as HTMLFormElement).get('test-checkbox'),
					submitter: event.submitter,
				};
			});
			const submitClick = vi.fn();
			await render(
				`<form (submit)="submit($event)">
					<brn-checkbox name="test-checkbox" />
					<button id="submit-button" type="submit" (click)="submitClick()">Submit</button>
				</form>`,
				{ imports, componentProperties: { submit, submitClick } },
			);
			const checkbox = screen.getByRole('checkbox');
			await user.keyboard('[Tab]');
			expect(checkbox).toHaveFocus();
			await user.keyboard('[Enter]');
			expect(submit.mock.calls.length).toBe(1);
			expect(lastResult<{ value: Submitted }>(submit)?.value).toBe(null);
			expect(lastResult<{ submitter: HTMLElement }>(submit)?.submitter).toBe(
				screen.getByRole('button', { name: 'Submit' }),
			);
			expect(submitClick.mock.calls.length).toBe(1);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('does not submit the form with Enter when the consumer prevents default [cb-47]', async () => {
			const user = userEvent.setup();
			const submit = submitterSpy();
			await render(
				`<form (submit)="submit($event)">
					<brn-checkbox name="test-checkbox" (keydown)="$event.preventDefault()" />
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { submit } },
			);
			const checkbox = screen.getByRole('checkbox');
			await user.keyboard('[Tab]');
			expect(checkbox).toHaveFocus();
			await user.keyboard('[Enter]');
			expect(submit.mock.calls.length).toBe(0);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			await user.keyboard('[/Enter]');
			await user.click(checkbox);
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			expect(submit.mock.calls.length).toBe(0);
		});

		it('does not submit the form with Enter when an ancestor prevents default [cb-48]', async () => {
			const user = userEvent.setup();
			const submit = submitterSpy();
			const keyDown = vi.fn((event: KeyboardEvent) => {
				const prevented = event.defaultPrevented;
				event.preventDefault();
				return prevented;
			});
			await render(
				`<form (submit)="submit($event)" (keydown)="keyDown($event)">
					<brn-checkbox name="test-checkbox" />
					<button type="submit">Submit</button>
				</form>`,
				{ imports, componentProperties: { submit, keyDown } },
			);
			const checkbox = screen.getByRole('checkbox');
			await user.keyboard('[Tab]');
			expect(checkbox).toHaveFocus();
			await user.keyboard('[Enter]');
			expect(lastResult(keyDown)).toBe(false);
			expect(submit.mock.calls.length).toBe(0);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('submits the form with Enter when readOnly [cb-49]', async () => {
			const user = userEvent.setup();
			const submit = submitterSpy();
			await render(
				`<form (submit)="submit($event)"><brn-checkbox name="test-checkbox" readonly /><button type="submit">Submit</button></form>`,
				{ imports, componentProperties: { submit } },
			);
			const checkbox = screen.getByRole('checkbox');
			await user.keyboard('[Tab]');
			expect(checkbox).toHaveFocus();
			await user.keyboard('[Enter]');
			expect(submit.mock.calls.length).toBe(1);
			expect(lastResult(submit)).toBe(screen.getByRole('button', { name: 'Submit' }));
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('does not submit the form with Enter when there is no submit button [cb-51]', async () => {
			const user = userEvent.setup();
			const submit = submitterSpy();
			await render(`<form (submit)="submit($event)"><brn-checkbox name="test-checkbox" /></form>`, {
				imports,
				componentProperties: { submit },
			});
			const checkbox = screen.getByRole('checkbox');
			await user.keyboard('[Tab]');
			expect(checkbox).toHaveFocus();
			await user.keyboard('[Enter]');
			expect(submit.mock.calls.length).toBe(0);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('does not submit the form with Enter when the default button is disabled [cb-52]', async () => {
			const user = userEvent.setup();
			const submit = submitterSpy();
			await render(
				`<form (submit)="submit($event)">
					<brn-checkbox name="test-checkbox" />
					<button type="submit" disabled>Disabled</button>
					<button type="submit">Enabled</button>
				</form>`,
				{ imports, componentProperties: { submit } },
			);
			const checkbox = screen.getByRole('checkbox');
			await user.keyboard('[Tab]');
			expect(checkbox).toHaveFocus();
			await user.keyboard('[Enter]');
			expect(submit.mock.calls.length).toBe(0);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('submits to an external form when `form` is provided [cb-53]', async () => {
			const user = userEvent.setup();
			const submit = formDataSpy('test-checkbox');
			await render(
				`<form id="external-form" (submit)="submit($event)"><button type="submit">Submit</button></form>
				<brn-checkbox name="test-checkbox" form="external-form" />`,
				{ imports, componentProperties: { submit } },
			);
			await user.click(screen.getByRole('checkbox'));
			await user.click(screen.getByRole('button'));
			expect(submit.mock.calls.length).toBe(1);
			expect(lastResult(submit)).toBe('on');
		});

		it('submits to an external form with Enter when `form` is provided [cb-54]', async () => {
			const user = userEvent.setup();
			const submit = submitterSpy();
			await render(
				`<brn-checkbox name="test-checkbox" form="external-form" />
				<form id="external-form" (submit)="submit($event)"><button type="submit">Submit</button></form>`,
				{ imports, componentProperties: { submit } },
			);
			const checkbox = screen.getByRole('checkbox');
			await user.keyboard('[Tab]');
			expect(checkbox).toHaveFocus();
			await user.keyboard('[Enter]');
			expect(submit.mock.calls.length).toBe(1);
			expect(lastResult(submit)).toBe(screen.getByRole('button'));
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('submits uncheckedValue to an external form when unchecked [cb-55]', async () => {
			const submit = formDataSpy('test-checkbox');
			await render(
				`<form id="external-form" (submit)="submit($event)"><button type="submit">Submit</button></form>
				<brn-checkbox name="test-checkbox" form="external-form" uncheckedValue="off" />`,
				{ imports, componentProperties: { submit } },
			);
			fireEvent.click(screen.getByRole('button'));
			expect(submit.mock.calls.length).toBe(1);
			expect(lastResult(submit)).toBe('off');
		});

		it('should include the custom checkbox value in form submission, matching native checkbox behavior [cb-56]', async () => {
			const user = userEvent.setup();
			const submit = formDataSpy('test-checkbox');
			await render(
				`<form (submit)="submit($event)"><brn-checkbox name="test-checkbox" value="test-value" /><button type="submit">Submit</button></form>`,
				{ imports, componentProperties: { submit } },
			);
			await user.click(screen.getByText('Submit'));
			expect(lastResult(submit)).toBe(null);
			await user.click(screen.getByRole('checkbox'));
			await user.click(screen.getByText('Submit'));
			expect(submit.mock.calls.length).toBe(2);
			expect(lastResult(submit)).toBe('test-value');
		});

		it('matches native checkbox form submission behavior [cb-57]', async () => {
			const user = userEvent.setup();
			const read = (name: string) =>
				vi.fn((event: SubmitEvent) => {
					event.preventDefault();
					const data = new FormData(event.currentTarget as HTMLFormElement);
					return { get: data.get(name), getAll: data.getAll(name) };
				});
			const native = read('native');
			const custom = read('custom');
			await render(
				`<form (submit)="native($event)"><input type="checkbox" name="native" data-testid="native" /><button type="submit">Native</button></form>
				<form (submit)="custom($event)"><brn-checkbox name="custom" /><button type="submit">Custom</button></form>`,
				{ imports, componentProperties: { native, custom } },
			);
			await user.click(screen.getByText('Native'));
			await user.click(screen.getByText('Custom'));
			expect(lastResult(custom)).toEqual(lastResult(native));
			expect(lastResult(custom)).toEqual({ get: null, getAll: [] });
			await user.click(screen.getByTestId('native'));
			await user.click(screen.getAllByRole('checkbox')[1] as HTMLElement);
			await user.click(screen.getByText('Native'));
			await user.click(screen.getByText('Custom'));
			expect(lastResult(custom)).toEqual(lastResult(native));
			expect(lastResult(custom)).toEqual({ get: 'on', getAll: ['on'] });
		});

		it('should submit uncheckedValue when checkbox is unchecked and uncheckedValue is specified [cb-58]', async () => {
			const user = userEvent.setup();
			const submit = formDataSpy('test-checkbox');
			await render(
				`<form (submit)="submit($event)"><brn-checkbox name="test-checkbox" uncheckedValue="off" /><button type="submit">Submit</button></form>`,
				{ imports, componentProperties: { submit } },
			);
			await user.click(screen.getByText('Submit'));
			expect(lastResult(submit)).toBe('off');
			await user.click(screen.getByRole('checkbox'));
			await user.click(screen.getByText('Submit'));
			expect(lastResult(submit)).toBe('on');
			await user.click(screen.getByRole('checkbox'));
			await user.click(screen.getByText('Submit'));
			expect(submit.mock.calls.length).toBe(3);
			expect(lastResult(submit)).toBe('off');
		});

		it('does not submit uncheckedValue when disabled [cb-59]', async () => {
			const user = userEvent.setup();
			const submit = formDataSpy('test-checkbox');
			await render(
				`<form (submit)="submit($event)"><brn-checkbox name="test-checkbox" uncheckedValue="off" disabled /><button type="submit">Submit</button></form>`,
				{ imports, componentProperties: { submit } },
			);
			await user.click(screen.getByRole('button', { name: 'Submit' }));
			expect(submit.mock.calls.length).toBe(1);
			expect(lastResult(submit)).toBe(null);
		});

		it('should submit custom uncheckedValue when checkbox is unchecked [cb-60]', async () => {
			const user = userEvent.setup();
			const submit = formDataSpy('test-checkbox');
			await render(
				`<form (submit)="submit($event)"><brn-checkbox name="test-checkbox" uncheckedValue="false" value="true" /><button type="submit">Submit</button></form>`,
				{ imports, componentProperties: { submit } },
			);
			await user.click(screen.getByText('Submit'));
			expect(lastResult(submit)).toBe('false');
			await user.click(screen.getByRole('checkbox'));
			await user.click(screen.getByText('Submit'));
			expect(submit.mock.calls.length).toBe(2);
			expect(lastResult(submit)).toBe('true');
		});
	});

	describe('Field', () => {
		it('[data-touched] [cb-63]', async () => {
			await render(`<brn-checkbox />`, { imports });
			const button = screen.getByRole('checkbox');
			expect(button).not.toHaveAttribute('data-touched');
			fireEvent.focusIn(button);
			fireEvent.focusOut(button);
			expect(button).toHaveAttribute('data-touched', '');
		});

		it('[data-dirty] [cb-64]', async () => {
			await render(`<brn-checkbox />`, { imports });
			const button = screen.getByRole('checkbox');
			expect(button).not.toHaveAttribute('data-dirty');
			fireEvent.click(button);
			expect(button).toHaveAttribute('data-dirty', '');
		});

		describe('[data-filled]', () => {
			it('adds [data-filled] attribute when checked after being initially unchecked [cb-65]', async () => {
				await render(`<brn-checkbox />`, { imports });
				const button = screen.getByRole('checkbox');
				expect(button).not.toHaveAttribute('data-filled');
				fireEvent.click(button);
				expect(button).toHaveAttribute('data-filled', '');
				fireEvent.click(button);
				expect(button).not.toHaveAttribute('data-filled');
			});

			it('removes [data-filled] attribute when unchecked after being initially checked [cb-66]', async () => {
				await render(`<brn-checkbox defaultChecked />`, { imports });
				const button = screen.getByRole('checkbox');
				expect(button).toHaveAttribute('data-filled');
				fireEvent.click(button);
				expect(button).not.toHaveAttribute('data-filled');
			});

			it('adds [data-filled] attribute when any checkbox is filled when inside a group [cb-68]', async () => {
				await render(
					`<div brnCheckboxGroup [defaultValue]="['1', '2']">
						<brn-checkbox name="1" aria-label="one" />
						<brn-checkbox name="2" aria-label="two" />
					</div>`,
					{ imports },
				);
				const one = screen.getByRole('checkbox', { name: 'one' });
				const two = screen.getByRole('checkbox', { name: 'two' });
				expect(one).toHaveAttribute('data-filled');
				expect(two).toHaveAttribute('data-filled');
				fireEvent.click(one);
				expect(one).toHaveAttribute('data-filled');
				expect(two).toHaveAttribute('data-filled');
				fireEvent.click(two);
				expect(one).not.toHaveAttribute('data-filled');
				expect(two).not.toHaveAttribute('data-filled');
			});
		});

		it('[data-focused] [cb-69]', async () => {
			await render(`<brn-checkbox />`, { imports });
			const button = screen.getByRole('checkbox');
			expect(button).not.toHaveAttribute('data-focused');
			fireEvent.focusIn(button);
			expect(button).toHaveAttribute('data-focused', '');
			fireEvent.focusOut(button);
			expect(button).not.toHaveAttribute('data-focused');
		});

		it('does not set [data-focused] when disabled [cb-70]', async () => {
			await render(`<brn-checkbox disabled />`, { imports });
			const button = screen.getByRole('checkbox');
			fireEvent.focusIn(button);
			expect(button).not.toHaveAttribute('data-focused');
		});

		it('is removed when the focused checkbox becomes disabled [cb-71]', async () => {
			const view = await render(`<brn-checkbox [disabled]="disabled" />`, {
				imports,
				componentProperties: { disabled: false },
			});
			const button = screen.getByRole('checkbox');
			button.focus();
			await expect.element(button).toHaveAttribute('data-focused', '');
			await view.rerender({ componentProperties: { disabled: true } });
			expect(button).not.toHaveAttribute('data-focused');
		});

		it('[data-invalid] [cb-74]', async () => {
			await render(`<brn-checkbox forceInvalid />`, { imports });
			const button = screen.getByRole('checkbox');
			expect(button).toHaveAttribute('data-invalid', '');
			expect(button).toHaveAttribute('aria-invalid', 'true');
		});

		it('Field.Description [cb-83, old-cb-9]', async () => {
			const view = await render(
				`<div brnField>
					<brn-checkbox aria-label="checkbox" aria-describedby="consumer-hint field-hint" />
					<p id="consumer-hint">Consumer hint</p>
					<p id="field-hint">Field hint</p>
					<p id="field-error">Field error</p>
				</div>`,
				{ imports: [BrnField, BrnCheckboxImports] },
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
	});

	describe('accessible name', () => {
		it('should change state when clicking the checkbox if it has a wrapping label [cb-84]', async () => {
			await render(`<label data-testid="label"><brn-checkbox />Toggle</label>`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			fireEvent.click(checkbox);
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			fireEvent.click(checkbox);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});

		it('sets `aria-labelledby` from a sibling label associated with the hidden input [cb-85]', async () => {
			await render(`<div><label for="checkbox-input">Label</label><brn-checkbox id="checkbox-input" /></div>`, {
				imports,
			});
			const label = screen.getByText('Label');
			expect(label.id).not.toBe('');
			expect(screen.getByRole('checkbox')).toHaveAttribute('aria-labelledby', label.id);
		});

		it('updates fallback `aria-labelledby` when the hidden input id changes [cb-86]', async () => {
			const view = await render(
				`<label for="checkbox-input-a">Label A</label>
				<label for="checkbox-input-b">Label B</label>
				<brn-checkbox [id]="id" />`,
				{ imports, componentProperties: { id: 'checkbox-input-a' } },
			);
			const checkbox = screen.getByRole('checkbox');
			const labelA = screen.getByText('Label A');
			expect(labelA.id).not.toBe('');
			expect(checkbox).toHaveAttribute('aria-labelledby', labelA.id);
			await view.rerender({ componentProperties: { id: 'checkbox-input-b' } });
			const labelB = screen.getByText('Label B');
			await vi.waitFor(() => expect(labelB.id).not.toBe(''));
			await expect.element(checkbox).toHaveAttribute('aria-labelledby', labelB.id);
			expect(labelB.id).not.toBe(labelA.id);
		});

		it('prefers `aria-label` over an associated label [cb-87]', async () => {
			await render(`<label><brn-checkbox aria-label="lease.pdf" />lease.pdf</label>`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).not.toHaveAttribute('aria-labelledby');
			expect(checkbox).toHaveAccessibleName('lease.pdf');
		});

		it.each(['', ' ', '\n\t '])('ignores a blank `aria-label` (%j) [cb-89]', async (ariaLabel) => {
			await render(
				`<label><brn-checkbox [aria-label]="ariaLabel" />Native label</label>
				<label for="blank-aria-label">Sibling label</label>
				<brn-checkbox id="blank-aria-label" [aria-label]="ariaLabel" />`,
				{ imports, componentProperties: { ariaLabel } },
			);
			const [nativeLabelled, siblingLabelled] = screen.getAllByRole('checkbox');
			expect(nativeLabelled).toHaveAccessibleName('Native label');
			expect(siblingLabelled).toHaveAccessibleName('Sibling label');
			expect(siblingLabelled).toHaveAttribute('aria-labelledby', screen.getByText('Sibling label').id);
		});

		it('updates the accessible name when `aria-label` is added, cleared, or removed [cb-90]', async () => {
			const view = await render(
				`<label for="dynamic-label">Associated label</label><brn-checkbox id="dynamic-label" [aria-label]="ariaLabel" />`,
				{ imports, componentProperties: { ariaLabel: null as string | null } },
			);
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAccessibleName('Associated label');
			await view.rerender({ componentProperties: { ariaLabel: 'Custom name' } });
			expect(checkbox).toHaveAccessibleName('Custom name');
			expect(checkbox).not.toHaveAttribute('aria-labelledby');
			await view.rerender({ componentProperties: { ariaLabel: ' \n\t ' } });
			expect(checkbox).toHaveAccessibleName('Associated label');
			await view.rerender({ componentProperties: { ariaLabel: 'Custom name' } });
			expect(checkbox).toHaveAccessibleName('Custom name');
			await view.rerender({ componentProperties: { ariaLabel: null } });
			expect(checkbox).toHaveAccessibleName('Associated label');
		});

		it('updates the accessible name when the associated label mounts and unmounts [cb-91]', async () => {
			const view = await render(
				`@if (showLabel) { <label for="dynamic-label">Associated label</label> }
				<brn-checkbox id="dynamic-label" [aria-label]="ariaLabel" />`,
				{ imports, componentProperties: { ariaLabel: null as string | null, showLabel: false } },
			);
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox).toHaveAccessibleName('');
			await view.rerender({ componentProperties: { showLabel: true, ariaLabel: null } });
			expect(checkbox).toHaveAccessibleName('Associated label');
			await view.rerender({ componentProperties: { showLabel: false, ariaLabel: null } });
			expect(checkbox).toHaveAccessibleName('');
			await view.rerender({ componentProperties: { showLabel: false, ariaLabel: 'Custom name' } });
			expect(checkbox).toHaveAccessibleName('Custom name');
			await view.rerender({ componentProperties: { showLabel: true, ariaLabel: 'Custom name' } });
			expect(checkbox).toHaveAccessibleName('Custom name');
			await view.rerender({ componentProperties: { showLabel: false, ariaLabel: 'Custom name' } });
			expect(checkbox).toHaveAccessibleName('Custom name');
			await view.rerender({ componentProperties: { showLabel: true, ariaLabel: null } });
			expect(checkbox).toHaveAccessibleName('Associated label');
		});

		it('can render a native button [cb-92]', async () => {
			const user = userEvent.setup();
			await render(`<brn-checkbox />`, { imports });
			const checkbox = screen.getByRole('checkbox');
			expect(checkbox.tagName).toBe('BUTTON');
			expect(checkbox).toHaveAttribute('type', 'button');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			await user.keyboard('[Tab]');
			expect(checkbox).toHaveFocus();
			await user.keyboard('[Enter]');
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
			await user.keyboard('[Space]');
			expect(checkbox).toHaveAttribute('aria-checked', 'true');
			await user.click(checkbox);
			expect(checkbox).toHaveAttribute('aria-checked', 'false');
		});
	});
});
