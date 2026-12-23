import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import {
	BRN_FORM_CONTROL,
	type BrnFormControlChangeDetails,
	type BrnFormControlRef,
} from '@spartan-ng/brain/form-control-next';
import { screen } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { BrnCombobox, BrnComboboxImports } from '../index';

const imports = [BrnComboboxImports, BrnFieldImports, ReactiveFormsModule, FormsModule];

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			<div brnCombobox multiple>
				<input brnComboboxInput />
				<button brnComboboxTrigger data-testid="trigger">open</button>
				<div brnComboboxPopup *brnComboboxPortal>
					<div brnComboboxList>
						<div brnComboboxItem value="a">a</div>
						<div brnComboboxItem value="b">b</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class PlainHost {
	public readonly control = viewChild.required<BrnCombobox, BrnFormControlRef<unknown>>(BrnCombobox, {
		read: BRN_FORM_CONTROL,
	});
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [formControl]="form">
			<input brnComboboxInput />
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
					<div brnComboboxItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class ReactiveHost {
	public readonly control = viewChild.required<BrnCombobox, BrnFormControlRef<unknown>>(BrnCombobox, {
		read: BRN_FORM_CONTROL,
	});
	public readonly form = new FormControl<readonly string[] | null>(null, [Validators.required]);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [ngModel]="model()" (ngModelChange)="model.set($event)">
			<input brnComboboxInput />
			<button brnComboboxTrigger data-testid="trigger">open</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
					<div brnComboboxItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class ModelHost {
	public readonly control = viewChild.required<BrnCombobox, BrnFormControlRef<unknown>>(BrnCombobox, {
		read: BRN_FORM_CONTROL,
	});
	public readonly model = signal<readonly string[] | undefined>(undefined);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form data-testid="form">
			<div brnField data-testid="field">
				<div brnCombobox name="choice" [multiple]="multiple()">
					<input brnComboboxInput data-testid="input" />
					<brn-combobox-inputs />
				</div>
			</div>
		</form>
	`,
})
class ModeHost {
	public readonly control = viewChild.required<BrnCombobox, BrnFormControlRef<unknown>>(BrnCombobox, {
		read: BRN_FORM_CONTROL,
	});
	public readonly multiple = signal(true);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form data-testid="form">
			<div brnCombobox name="choice" [multiple]="multiple()" (valueChangeDetails)="turnSingle($event)">
				<input brnComboboxInput data-testid="input" />
				<button brnComboboxTrigger data-testid="trigger">open</button>
				<brn-combobox-inputs />
				<div brnComboboxPopup *brnComboboxPortal>
					<div brnComboboxList><div brnComboboxItem value="a">a</div></div>
				</div>
			</div>
		</form>
	`,
})
class ModeInAHandlerHost {
	private readonly _view = inject(ChangeDetectorRef);
	public readonly multiple = signal(true);

	public turnSingle(change: BrnFormControlChangeDetails<unknown>): void {
		change.cancel();
		this.multiple.set(false);
		this._view.detectChanges();
	}
}

async function create<Host>(type: new () => Host) {
	const fixture = TestBed.createComponent(type);
	await fixture.whenStable();
	const pick = async (name: string): Promise<void> => {
		if (screen.queryByRole('option', { name }) === null) await userEvent.click(screen.getByTestId('trigger'));
		await userEvent.click(await screen.findByRole('option', { name }));
		await fixture.whenStable();
	};
	return { host: fixture.componentInstance, pick, rendered: () => fixture.whenStable() };
}

const marks = (): readonly string[] =>
	['data-dirty', 'data-filled'].filter((name) => screen.getByTestId('field').hasAttribute(name));

describe('an untouched multiple combobox', () => {
	it('starts with an empty list, and its field is clean again once the last choice is taken away', async () => {
		const { host, pick } = await create(PlainHost);
		expect(host.control().value()).toEqual([]);
		expect(marks()).toEqual([]);
		await pick('a');
		expect(marks()).toEqual(['data-dirty', 'data-filled']);
		await pick('a');
		expect(host.control().value()).toEqual([]);
		expect(marks()).toEqual([]);
	});

	it('keeps the null of a reactive form, which finds it empty before the first choice and after the last', async () => {
		const { host, pick } = await create(ReactiveHost);
		expect(host.control().value()).toBeNull();
		expect(host.form.value).toBeNull();
		expect(host.form.hasError('required')).toBe(true);
		await pick('a');
		expect(host.form.value).toEqual(['a']);
		expect(host.form.valid).toBe(true);
		await pick('a');
		expect(host.form.value).toEqual([]);
		expect(host.form.hasError('required')).toBe(true);
	});

	it('writes nothing to ngModel before the first choice', async () => {
		const { host, pick } = await create(ModelHost);
		expect(host.model()).toBeUndefined();
		await pick('b');
		expect(host.model()).toEqual(['b']);
	});

	it('has no value when it turns into a single one before the first choice', async () => {
		const { host, rendered } = await create(ModeHost);
		host.multiple.set(false);
		await rendered();
		expect(host.control().value()).toBeNull();
		expect(marks()).toEqual([]);
		expect(screen.getByTestId('input')).toHaveValue('');
		expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('choice')).toEqual(['']);
	});

	it('starts with an empty list when a single one turns into it', async () => {
		const { host, rendered } = await create(ModeHost);
		host.multiple.set(false);
		await rendered();
		host.multiple.set(true);
		await rendered();
		expect(host.control().value()).toEqual([]);
		expect(marks()).toEqual([]);
	});

	it('has no value when a handler refuses the first choice and turns it into a single one', async () => {
		const { host, pick } = await create(ModeInAHandlerHost);
		await pick('a');
		expect(host.multiple()).toBe(false);
		expect(screen.getByTestId('input')).toHaveValue('');
		expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('choice')).toEqual(['']);
	});
});
