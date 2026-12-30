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
import { BrnSelect, BrnSelectImports } from '../index';

const imports = [BrnSelectImports, BrnFieldImports, ReactiveFormsModule, FormsModule];

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			<div brnSelect multiple>
				<button brnSelectTrigger data-testid="trigger">open</button>
				<div brnSelectPopup *brnSelectPortal>
					<div brnSelectList>
						<div brnSelectItem value="a">a</div>
						<div brnSelectItem value="b">b</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class PlainHost {
	public readonly control = viewChild.required<BrnSelect, BrnFormControlRef<unknown>>(BrnSelect, {
		read: BRN_FORM_CONTROL,
	});
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [formControl]="form">
			<button brnSelectTrigger data-testid="trigger">open</button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectList>
					<div brnSelectItem value="a">a</div>
					<div brnSelectItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class ReactiveHost {
	public readonly control = viewChild.required<BrnSelect, BrnFormControlRef<unknown>>(BrnSelect, {
		read: BRN_FORM_CONTROL,
	});
	public readonly form = new FormControl<readonly string[] | null>(null, [Validators.required]);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect multiple [ngModel]="model()" (ngModelChange)="model.set($event)">
			<button brnSelectTrigger data-testid="trigger">open</button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectList>
					<div brnSelectItem value="a">a</div>
					<div brnSelectItem value="b">b</div>
				</div>
			</div>
		</div>
	`,
})
class ModelHost {
	public readonly control = viewChild.required<BrnSelect, BrnFormControlRef<unknown>>(BrnSelect, {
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
				<div brnSelect name="choice" [multiple]="multiple()">
					<button brnSelectTrigger data-testid="trigger"><brn-select-value placeholder="Pick one" /></button>
					<brn-select-inputs />
				</div>
			</div>
		</form>
	`,
})
class ModeHost {
	public readonly control = viewChild.required<BrnSelect, BrnFormControlRef<unknown>>(BrnSelect, {
		read: BRN_FORM_CONTROL,
	});
	public readonly multiple = signal(true);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [multiple]="multiple()">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
		</div>
	`,
})
class NoPlaceholderHost {
	public readonly multiple = signal(true);
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form data-testid="form">
			<div brnField data-testid="field">
				<div brnSelect name="choice">
					<button brnSelectTrigger data-testid="trigger">open</button>
					<brn-select-inputs />
					<div brnSelectPopup *brnSelectPortal>
						<div brnSelectList><div brnSelectItem [value]="empty">a</div></div>
					</div>
				</div>
			</div>
		</form>
	`,
})
class ListItemHost {
	public readonly empty: readonly string[] = [];
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form data-testid="form">
			<div brnSelect name="choice" [multiple]="multiple()" (valueChangeDetails)="turnSingle($event)">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value placeholder="Pick one" /></button>
				<brn-select-inputs />
				<div brnSelectPopup *brnSelectPortal>
					<div brnSelectList><div brnSelectItem value="a">a</div></div>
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

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field" validationMode="onChange">
			<div brnSelect multiple required name="choice" [value]="value()">
				<button brnSelectTrigger data-testid="trigger">open</button>
				<brn-select-inputs />
			</div>
		</div>
	`,
})
class RequiredHost {
	public readonly value = signal<readonly string[] | null>(null);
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

describe('an untouched multiple select', () => {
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
		expect(screen.getByTestId('trigger')).toHaveTextContent('Pick one');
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
		expect(screen.getByTestId('trigger')).toHaveTextContent('Pick one');
		expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('choice')).toEqual(['']);
	});

	it('shows no text without a placeholder when it turns into a single one', async () => {
		const { host, rendered } = await create(NoPlaceholderHost);
		host.multiple.set(false);
		await rendered();
		expect(screen.getByTestId('trigger')).toHaveTextContent(/^$/);
	});

	it('is missing when it is required and its null turns into an empty list, and its field stays clean', async () => {
		const { host, rendered } = await create(RequiredHost);
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-invalid');
		host.value.set([]);
		await rendered();
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-valid');
		expect(marks()).toEqual([]);
	});

	it('leaves a single select alone whose item stands for an empty list', async () => {
		const { pick } = await create(ListItemHost);
		await pick('a');
		expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).getAll('choice')).toEqual(['[]']);
	});

	it('leaves the field clean when an item that stands for an empty list is picked, different from Base UI', async () => {
		const { pick } = await create(ListItemHost);
		await pick('a');
		expect(marks()).toEqual([]);
	});
});
