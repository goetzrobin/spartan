import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { BrnField, BrnFieldA11yService } from '@spartan-ng/brain/field';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnRadioGroupImports } from '../index';
import { checked, group, imports, inputOf, radios } from './brn-radio-group-testing.test';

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

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnRadioGroup [disabled]="disabled()">
			@if (first()) {
				<brn-radio value="a" [disabled]="firstDisabled()" />
			}
			<brn-radio value="b" />
		</div>
	`,
})
class Focusable {
	public readonly disabled = signal(false);
	public readonly first = signal(true);
	public readonly firstDisabled = signal(false);
}

describe('BrnRadioGroup, Base UI RadioGroup: native form data', () => {
	it('should return null when no radio is selected (matching native behavior) [rg-35]', async () => {
		const submit = formDataSpy('test-group');
		await render(
			`<form (submit)="submit($event)">
				<div brnRadioGroup name="test-group"><brn-radio value="option-a" /><brn-radio value="option-b" /></div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		fireEvent.click(screen.getByText('Submit'));
		expect(submit).toHaveBeenCalledTimes(1);
		expect(lastResult(submit)).toBeNull();
	});

	it('should return null in form data when no radio is selected [rg-36]', async () => {
		await render(
			`<form data-testid="form">
				<div brnRadioGroup name="group"><brn-radio value="a" /><brn-radio value="b" /><brn-radio value="c" /></div>
			</form>`,
			{ imports },
		);
		expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('group')).toBeNull();
	});

	it('should include selected radio value in form data [rg-37]', async () => {
		await render(
			`<form data-testid="form">
				<div brnRadioGroup name="group"><brn-radio value="a" /><brn-radio value="b" /><brn-radio value="c" /></div>
			</form>`,
			{ imports },
		);
		fireEvent.click(radios()[0] as HTMLElement);
		expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('group')).toBe('a');
		fireEvent.click(radios()[2] as HTMLElement);
		expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('group')).toEqual(['c']);
	});

	it('submits the serialized value of a radio whose value is not a string [ng-rg-17]', async () => {
		await render(
			`<form data-testid="form">
				<div brnRadioGroup name="group" [defaultValue]="2">
					<brn-radio [value]="1" /><brn-radio [value]="2" /><brn-radio [value]="{ id: 3 }" />
				</div>
			</form>`,
			{ imports },
		);
		const form = screen.getByTestId<HTMLFormElement>('form');
		expect(new FormData(form).get('group')).toBe('2');
		fireEvent.click(radios()[2] as HTMLElement);
		expect(new FormData(form).get('group')).toBe('{"id":3}');
	});
});

describe('BrnRadioGroup, Base UI RadioGroup: Form', () => {
	it('submits to an external form when `form` is provided [rg-72]', async () => {
		const submit = formDataSpy('group');
		await render(
			`<form id="external-form" (submit)="submit($event)"><button type="submit">Submit</button></form>
			<div brnRadioGroup name="group" form="external-form" defaultValue="b">
				<brn-radio value="a" /><brn-radio value="b" />
			</div>`,
			{ imports, componentProperties: { submit } },
		);
		fireEvent.click(screen.getByRole('button'));
		expect(submit).toHaveBeenCalledTimes(1);
		expect(lastResult(submit)).toBe('b');
	});

	it('triggers native HTML validation on submit [rg-73]', async () => {
		const user = userEvent.setup();
		const submit = formDataSpy('group');
		const invalid = vi.fn();
		await render(
			`<form (submit)="submit($event)">
				<div brnRadioGroup name="group" required><brn-radio value="a" /></div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		const radio = screen.getByRole('radio');
		const input = inputOf(radio);
		input.addEventListener('invalid', invalid);
		expect(group()).toHaveAttribute('aria-required', 'true');
		expect(input.validity.valueMissing).toBe(true);
		await user.click(screen.getByText('Submit'));
		expect(invalid).toHaveBeenCalledTimes(1);
		expect(submit).not.toHaveBeenCalled();
		expect(radio).toHaveFocus();
	});

	it('clears required validation when a value is selected [rg-87]', async () => {
		const user = userEvent.setup();
		const submit = formDataSpy('group');
		await render(
			`<form (submit)="submit($event)">
				<div brnRadioGroup name="group" required><brn-radio value="a" /><brn-radio value="b" /></div>
				<button type="submit">Submit</button>
			</form>`,
			{ imports, componentProperties: { submit } },
		);
		const [a, b] = radios() as [HTMLElement, HTMLElement];
		await user.click(screen.getByText('Submit'));
		expect(submit).not.toHaveBeenCalled();
		expect(inputOf(a).validity.valueMissing).toBe(true);
		await user.click(b);
		expect(inputOf(a).validity.valid).toBe(true);
		expect(inputOf(b).validity.valid).toBe(true);
		await user.click(screen.getByText('Submit'));
		expect(submit).toHaveBeenCalledTimes(1);
		expect(lastResult(submit)).toBe('b');
	});

	it('keeps its value and its hidden inputs through a native form reset [ng-rg-18]', async () => {
		const view = await render(
			`<form data-testid="form">
				<div brnRadioGroup name="group"><brn-radio value="a" /><brn-radio value="b" /></div>
			</form>`,
			{ imports },
		);
		const form = screen.getByTestId<HTMLFormElement>('form');
		fireEvent.click(radios()[1] as HTMLElement);
		form.reset();
		view.detectChanges();
		expect(checked()).toEqual(['false', 'true']);
		expect(new FormData(form).get('group')).toBe('b');
	});
});

describe('BrnRadioGroup, Base UI RadioGroup: Field', () => {
	it('is removed when the focused group becomes disabled [rg-52]', async () => {
		const view = await render(Focusable);
		(radios()[0] as HTMLElement).focus();
		view.detectChanges();
		expect(group()).toHaveAttribute('data-focused', '');
		view.fixture.componentInstance.disabled.set(true);
		view.detectChanges();
		expect(group()).not.toHaveAttribute('data-focused');
	});

	it('is kept when a previously focused radio unmounts after focus moves to a sibling [rg-54]', async () => {
		const view = await render(Focusable);
		const [first, second] = radios() as [HTMLElement, HTMLElement];
		first.focus();
		second.focus();
		view.detectChanges();
		expect(second).toHaveFocus();
		expect(group()).toHaveAttribute('data-focused', '');
		view.fixture.componentInstance.first.set(false);
		view.detectChanges();
		expect(second).toHaveFocus();
		expect(group()).toHaveAttribute('data-focused', '');
	});

	it('is removed when the focused radio unmounts but its group remains [rg-55]', async () => {
		const view = await render(Focusable);
		(radios()[0] as HTMLElement).focus();
		view.detectChanges();
		expect(group()).toHaveAttribute('data-focused', '');
		view.fixture.componentInstance.first.set(false);
		view.detectChanges();
		await view.fixture.whenStable();
		view.detectChanges();
		expect(group()).not.toHaveAttribute('data-focused');
	});

	it('is not reacquired when a radio disabled while focused is refocused [rg-57]', async () => {
		const view = await render(Focusable);
		const first = radios()[0] as HTMLElement;
		first.focus();
		view.detectChanges();
		expect(group()).toHaveAttribute('data-focused', '');
		view.fixture.componentInstance.firstDisabled.set(true);
		view.detectChanges();
		await view.fixture.whenStable();
		view.detectChanges();
		expect(group()).not.toHaveAttribute('data-focused');
		first.blur();
		first.focus();
		view.detectChanges();
		expect(group()).not.toHaveAttribute('data-focused');
	});

	it('links the group and individual radios [rg-66, rg-92]', async () => {
		const view = await render(
			`<div brnField>
				<div brnRadioGroup aria-describedby="external-description">
					<brn-radio value="fuji-apple" aria-describedby="radio-description" />
				</div>
				<p id="group-description">Group description</p>
				<p id="group-error">Group error</p>
			</div>`,
			{ imports: [BrnField, BrnRadioGroupImports] },
		);
		const a11y = view.fixture.debugElement.query(By.directive(BrnField)).injector.get(BrnFieldA11yService);
		a11y.registerDescription('group-description');
		view.detectChanges();
		const radio = screen.getByRole('radio');
		expect(radio).toHaveAttribute('aria-describedby', 'radio-description group-description');
		expect(group()).toHaveAttribute('aria-describedby', 'external-description group-description');
		expect(radio.closest('brn-radio')).not.toHaveAttribute('aria-describedby');
		a11y.registerError('group-error');
		view.detectChanges();
		expect(radio).toHaveAttribute('aria-describedby', 'radio-description group-description group-error');
		expect(group()).toHaveAttribute('aria-describedby', 'external-description group-description group-error');
	});
});
