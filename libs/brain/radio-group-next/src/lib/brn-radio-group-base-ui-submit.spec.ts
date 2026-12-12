import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnRadioGroupImports } from '../index';
import { checked, group, imports, radios } from './brn-radio-group-testing.test';

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form data-testid="form" (submit)="$event.preventDefault(); submits.push(values())">
			<fieldset [disabled]="fieldsetDisabled()">
				<div brnRadioGroup name="choice" defaultValue="a" [required]="required()">
					@if (mounted()) {
						<brn-radio value="a" [disabled]="firstDisabled()" />
						<brn-radio value="b" />
					}
				</div>
			</fieldset>
			<button type="submit">Submit</button>
		</form>
	`,
})
class Submitting {
	public readonly fieldsetDisabled = signal(false);
	public readonly firstDisabled = signal(false);
	public readonly required = signal(false);
	public readonly mounted = signal(true);
	public readonly submits: FormDataEntryValue[][] = [];

	public values(): FormDataEntryValue[] {
		const form = document.querySelector<HTMLFormElement>('[data-testid="form"]');
		return form === null ? [] : new FormData(form).getAll('choice');
	}
}

async function submitting(setup: (host: Submitting) => void = () => undefined) {
	const view = await render(Submitting, { detectChangesOnRender: false });
	const host = view.fixture.componentInstance;
	setup(host);
	view.detectChanges();
	await view.fixture.whenStable();
	const change = async (update: (host: Submitting) => void): Promise<void> => {
		update(host);
		view.detectChanges();
		await view.fixture.whenStable();
	};
	return { host, change };
}

describe('BrnRadioGroup, Base UI RadioGroup: Form, as native form data', () => {
	it('submits null to onFormSubmit when no radio is selected [rg-74]', async () => {
		const submits: (FormDataEntryValue | null)[] = [];
		await render(
			`<form #form (submit)="$event.preventDefault(); submits.push(read(form))">
				<div brnRadioGroup name="group"><brn-radio value="a" /><brn-radio value="b" /></div>
				<button type="submit">Submit</button>
			</form>`,
			{
				imports,
				componentProperties: { submits, read: (form: HTMLFormElement) => new FormData(form).get('group') },
			},
		);
		fireEvent.click(screen.getByText('Submit'));
		expect(submits).toEqual([null]);
	});

	it('unblocks submission after every radio in the group unmounts [rg-75]', async () => {
		const user = userEvent.setup();
		const { host, change } = await submitting((start) => start.required.set(true));
		await change((current) => current.mounted.set(false));
		await user.click(screen.getByText('Submit'));
		expect(host.submits).toEqual([[]]);
	});

	it('excludes a disabled selected radio from onFormSubmit to match native form data [rg-77]', async () => {
		const { host, change } = await submitting();
		expect(host.values()).toEqual(['a']);
		await change((current) => current.firstDisabled.set(true));
		expect(checked()).toEqual(['true', 'false']);
		expect(host.values()).toEqual([]);
		fireEvent.click(screen.getByText('Submit'));
		expect(host.submits).toEqual([[]]);
	});

	it('includes a selected radio again when it is re-enabled before form submission [rg-78]', async () => {
		const { host, change } = await submitting((start) => start.firstDisabled.set(true));
		expect(host.values()).toEqual([]);
		await change((current) => current.firstDisabled.set(false));
		fireEvent.click(screen.getByText('Submit'));
		expect(host.submits).toEqual([['a']]);
	});

	it('excludes an initially disabled selected radio from onFormSubmit to match native form data [rg-79]', async () => {
		const { host } = await submitting((start) => start.firstDisabled.set(true));
		expect(checked()).toEqual(['true', 'false']);
		fireEvent.click(screen.getByText('Submit'));
		expect(host.submits).toEqual([[]]);
	});

	it('projects an enabled selected radio, matching native form data [rg-80]', async () => {
		const { host } = await submitting();
		fireEvent.click(radios()[1] as HTMLElement);
		expect(host.values()).toEqual(['b']);
		fireEvent.click(screen.getByText('Submit'));
		expect(host.submits).toEqual([['b']]);
	});

	it('excludes a radio disabled through an ancestor fieldset disabled to match native form data [rg-81]', async () => {
		const { host } = await submitting((start) => start.fieldsetDisabled.set(true));
		expect(checked()).toEqual(['true', 'false']);
		for (const radio of radios()) expect(radio).toBeDisabled();
		(radios()[1] as HTMLElement).click();
		expect(checked()).toEqual(['true', 'false']);
		fireEvent.click(screen.getByText('Submit'));
		expect(host.submits).toEqual([[]]);
	});

	it('includes a selected radio after its ancestor fieldset is enabled [rg-82]', async () => {
		const { host, change } = await submitting((start) => start.fieldsetDisabled.set(true));
		expect(host.values()).toEqual([]);
		await change((current) => current.fieldsetDisabled.set(false));
		expect(host.values()).toEqual(['a']);
		fireEvent.click(screen.getByText('Submit'));
		expect(host.submits).toEqual([['a']]);
	});

	it('omits a radio associated to another form via the `form` prop [rg-83]', async () => {
		await render(
			`<form id="external-form" data-testid="external"></form>
			<form data-testid="form">
				<div brnRadioGroup name="choice" form="external-form" defaultValue="a"><brn-radio value="a" /></div>
			</form>`,
			{ imports },
		);
		expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('choice')).toEqual([]);
		expect(new FormData(screen.getByTestId<HTMLFormElement>('external')).getAll('choice')).toEqual(['a']);
	});

	it('submits null when the selected radio in a required group is disabled, matching native validity [rg-86]', async () => {
		const user = userEvent.setup();
		const { host } = await submitting((start) => {
			start.required.set(true);
			start.firstDisabled.set(true);
		});
		expect(host.values()).toEqual([]);
		await user.click(screen.getByText('Submit'));
		expect(host.submits).toEqual([[]]);
	});
});

describe('BrnRadioGroup, Base UI RadioGroup: validation on blur', () => {
	it('onBlur validates only when focus leaves the group [rg-68]', async () => {
		const user = userEvent.setup();
		const control = new FormControl<string | null>(null, { validators: [Validators.required], updateOn: 'blur' });
		const touched = vi.fn();
		await render(
			`<div brnRadioGroup [formControl]="control" (touched)="touched()">
				<brn-radio value="a" /><brn-radio value="b" />
			</div>
			<button type="button">Outside</button>`,
			{ imports: [...BrnRadioGroupImports, ReactiveFormsModule], componentProperties: { control, touched } },
		);
		const [a, b] = radios() as [HTMLElement, HTMLElement];
		await user.click(a);
		expect(control.value).toBeNull();
		await user.keyboard('{ArrowDown}');
		expect(b).toHaveFocus();
		expect(checked()).toEqual(['false', 'true']);
		expect(control.value).toBeNull();
		expect(group()).not.toHaveAttribute('aria-invalid');
		await user.click(screen.getByText('Outside'));
		expect(control.value).toBe('b');
		expect(control.touched).toBe(true);
		expect(control.valid).toBe(true);
	});
});
