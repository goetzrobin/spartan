import { ChangeDetectionStrategy, Component, DestroyRef, forwardRef, inject, input, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import {
	type ControlValueAccessor,
	FormControl,
	NG_VALUE_ACCESSOR,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';
import { BRN_LABELABLE } from './brn-field-token';

@Component({
	selector: 'brn-test-child-input',
	imports: [ReactiveFormsModule, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input [formControl]="control()" [id]="inputId()" brnFieldControl />
	`,
})
class ChildInput {
	public readonly control = input.required<FormControl>();
	public readonly inputId = input.required<string>();
}

@Component({
	selector: 'brn-test-proxy-input',
	imports: [ReactiveFormsModule, BrnFieldImports],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ProxyInput), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input [formControl]="proxy" brnFieldControl />
	`,
})
class ProxyInput implements ControlValueAccessor {
	public readonly proxy = new FormControl('');
	private readonly _changes = signal<(value: string | null) => void>(() => undefined);
	protected readonly _forwarding = this.proxy.valueChanges.subscribe((value) => {
		this._changes()(value);
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._forwarding.unsubscribe();
	});

	public writeValue(value: string): void {
		this.proxy.setValue(value, { emitEvent: false });
	}

	public registerOnChange(fn: (value: string | null) => void): void {
		this._changes.set(fn);
	}

	public registerOnTouched(): void {
		return undefined;
	}
}

@Component({
	selector: 'brn-test-range-input',
	imports: [BrnFieldImports],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RangeInput), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input id="from" brnFieldControl />
		<input id="to" brnFieldControl />
	`,
})
class RangeInput implements ControlValueAccessor {
	public writeValue(): void {
		return undefined;
	}

	public registerOnChange(): void {
		return undefined;
	}

	public registerOnTouched(): void {
		return undefined;
	}
}

@Component({
	selector: 'brn-test-effect-control',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '',
})
class EffectControl {
	private readonly _labelable = inject(BRN_LABELABLE);
	public readonly registered = this._labelable.send({
		type: 'control-id-registered',
		source: 'effect-control',
		id: 'effect-control',
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._labelable.send({ type: 'control-id-unregistered', source: 'effect-control' });
	});
}

const imports = [...BrnFieldImports, ReactiveFormsModule, ChildInput, ProxyInput, RangeInput, EffectControl];

function touched(control: FormControl): FormControl {
	control.markAsTouched();
	return control;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

function fieldMessages(spy: { readonly mock: { readonly calls: readonly (readonly unknown[])[] } }): unknown {
	return spy.mock.calls.filter((call) => call.some((part) => /brnField|field/i.test(String(part))));
}

describe('BrnField with a control rendered by a child component, ng-primitives registered control', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('reads the status and errors of a control rendered by a child component [ngfld-109]', async () => {
		const control = new FormControl('', [Validators.required]);
		const { fixture } = await render(
			`<div brnField validationMode="onBlur" data-testid="field">
				<label brnFieldLabel>Name</label>
				<brn-test-child-input [control]="control" inputId="name" />
				<div brnFieldError match="required" data-testid="error">Required</div>
			</div>`,
			{ imports, componentProperties: { control } },
		);
		await settle(fixture);
		const field = screen.getByTestId('field');
		expect(field).not.toHaveAttribute('data-invalid');
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');

		control.markAsTouched();
		await settle(fixture);
		expect(field).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('Required');
		expect(field).not.toHaveAttribute('data-dirty');

		control.markAsDirty();
		await settle(fixture);
		expect(field).toHaveAttribute('data-dirty', '');
	});

	it('follows the visible control when @if swaps the child component [ngfld-110]', async () => {
		const required = touched(new FormControl('', [Validators.required]));
		const optional = touched(new FormControl(''));
		const { fixture, rerender } = await render(
			`<div brnField validationMode="onBlur" data-testid="field">
				<label brnFieldLabel data-testid="label">Value</label>
				@if (first) {
					<brn-test-child-input [control]="required" inputId="first" />
				}
				@if (!first) {
					<brn-test-child-input [control]="optional" inputId="second" />
				}
			</div>`,
			{ imports, componentProperties: { first: true, required, optional } },
		);
		const swap = async (first: boolean) => {
			await rerender({ componentProperties: { first, required, optional } });
			await settle(fixture);
		};
		await settle(fixture);
		expect(screen.getByTestId('label')).toHaveAttribute('for', 'first');
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid', '');

		await swap(false);
		expect(screen.getByTestId('label')).toHaveAttribute('for', 'second');
		expect(screen.getByTestId('field')).toHaveAttribute('data-valid', '');
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-invalid');

		await swap(true);
		expect(screen.getByTestId('label')).toHaveAttribute('for', 'first');
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid', '');
	});

	it('falls back to the remaining control when the active one leaves [ngfld-111]', async () => {
		const required = touched(new FormControl('', [Validators.required]));
		const optional = touched(new FormControl(''));
		const { fixture, rerender } = await render(
			`<div brnField validationMode="onBlur" data-testid="field">
				<label brnFieldLabel data-testid="label">Value</label>
				<brn-test-child-input [control]="required" inputId="first" />
				@if (showSecond) {
					<brn-test-child-input [control]="optional" inputId="second" />
				}
			</div>`,
			{ imports, componentProperties: { showSecond: true, required, optional } },
		);
		await settle(fixture);

		await rerender({ componentProperties: { showSecond: false, required, optional } });
		await settle(fixture);
		expect(screen.getByTestId('label')).toHaveAttribute('for', 'first');
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid', '');
	});

	it('clears the status when the last registered control leaves [ngfld-112]', async () => {
		const control = touched(new FormControl('', [Validators.required]));
		const { fixture, rerender } = await render(
			`<div brnField validationMode="onBlur" data-testid="field">
				@if (show) {
					<brn-test-child-input [control]="control" inputId="name" />
				}
				<div brnFieldError match="required" data-testid="error">Required</div>
			</div>`,
			{ imports, componentProperties: { show: true, control } },
		);
		await settle(fixture);
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid', '');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');

		await rerender({ componentProperties: { show: false, control } });
		await settle(fixture);
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-invalid');
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		});
	});

	it('prefers the control in its own template over a control registered from inside it [ngfld-113]', async () => {
		const control = touched(new FormControl('', [Validators.required]));
		const { fixture } = await render(
			`<div brnField validationMode="onBlur" data-testid="field">
				<brn-test-proxy-input [formControl]="control" />
			</div>`,
			{ imports, componentProperties: { control } },
		);
		await settle(fixture);
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid', '');
	});

	it('warns in dev mode when a second control registers with the same form field [ngfld-114]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const { fixture } = await render(
			`<div brnField>
				<label brnFieldLabel data-testid="label">Value</label>
				<brn-test-child-input [control]="first" inputId="first" />
				<brn-test-child-input [control]="second" inputId="second" />
			</div>`,
			{ imports, componentProperties: { first: new FormControl(''), second: new FormControl('') } },
		);
		await settle(fixture);
		expect(fieldMessages(warn)).toEqual([]);
		expect(fieldMessages(error)).toEqual([]);
		expect(screen.getByTestId('label')).toHaveAttribute('for', 'first');
		expect(document.getElementById('first')).toHaveAttribute('aria-labelledby', screen.getByTestId('label').id);
		expect(document.getElementById('second')).toHaveAttribute('aria-labelledby', screen.getByTestId('label').id);
	});

	it('does not warn when two elements resolve the same control [ngfld-115]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const control = touched(new FormControl('', [Validators.required]));
		const { fixture } = await render(
			`<div brnField validationMode="onBlur" data-testid="field">
				<brn-test-range-input [formControl]="control" />
			</div>`,
			{ imports, componentProperties: { control } },
		);
		await settle(fixture);
		expect(fieldMessages(warn)).toEqual([]);
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid', '');
		expect(document.getElementById('from')).toHaveAttribute('aria-invalid', 'true');
		expect(document.getElementById('to')).toHaveAttribute('aria-invalid', 'true');
	});

	it('does not warn for a single control [ngfld-116]', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const { fixture } = await render(
			`<div brnField>
				<brn-test-child-input [control]="control" inputId="only" />
			</div>`,
			{ imports, componentProperties: { control: new FormControl('') } },
		);
		await settle(fixture);
		expect(document.getElementById('only')).toBeInTheDocument();
		expect(fieldMessages(warn)).toEqual([]);
	});

	it('lets a consumer register a control from an effect without looping [ngfld-117]', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const { fixture, rerender } = await render(
			`<div brnField>
				<label data-testid="label" brnFieldLabel>Name</label>
				@if (show) {
					<brn-test-effect-control />
				}
			</div>`,
			{ imports, componentProperties: { show: true } },
		);
		await settle(fixture);
		expect(screen.getByTestId('label')).toHaveAttribute('for', 'effect-control');

		await rerender({ componentProperties: { show: false } });
		await settle(fixture);
		expect(screen.getByTestId('label')).not.toHaveAttribute('for');
		expect(error).not.toHaveBeenCalled();
	});
});
