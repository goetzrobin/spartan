import { ChangeDetectionStrategy, Component, forwardRef, signal } from '@angular/core';
import {
	type ControlValueAccessor,
	FormControl,
	NG_VALUE_ACCESSOR,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnFieldImports } from '../index';

type Listener = (value: string) => void;

@Component({
	selector: 'brn-test-search',
	imports: [BrnFieldImports],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SearchInput), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnFieldControl [value]="value()" (input)="changed($event)" (blur)="left()" />
	`,
})
class SearchInput implements ControlValueAccessor {
	public readonly value = signal('');
	private readonly _changes = signal<Listener>(() => undefined);
	private readonly _touches = signal<() => void>(() => undefined);

	public writeValue(value: unknown): void {
		this.value.set(typeof value === 'string' ? value : '');
	}

	public registerOnChange(listener: Listener): void {
		this._changes.set(listener);
	}

	public registerOnTouched(listener: () => void): void {
		this._touches.set(listener);
	}

	protected changed(event: Event): void {
		const value = event.target instanceof HTMLInputElement ? event.target.value : '';
		this.value.set(value);
		this._changes()(value);
	}

	protected left(): void {
		this._touches()();
	}
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule, SearchInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<brn-test-search brnFieldBinding [formControl]="query" />
		</div>
	`,
})
class NestedHost {
	public readonly query = new FormControl('', { validators: Validators.required });
}

describe('a field around a value accessor that wraps a field control', () => {
	it('shows the required error of the outer form control once it is touched', async () => {
		const view = await render(NestedHost);
		const field = screen.getByTestId('field');
		expect(field).not.toHaveAttribute('data-invalid');

		view.fixture.componentInstance.query.markAsTouched();
		await view.fixture.whenStable();
		expect(field).toHaveAttribute('data-invalid');
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
	});

	it('follows the outer form control as the inner input is typed into', async () => {
		const user = userEvent.setup();
		const view = await render(NestedHost);
		const input = screen.getByRole('textbox');
		await user.click(input);
		await user.tab();
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');

		await user.type(input, 'a');
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.query.value).toBe('a');
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-invalid');
	});
});

@Component({
	selector: 'brn-test-plain-control',
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<input brnFieldControl data-testid="plain" />
		}
	`,
})
class PlainControl {
	public readonly shown = signal(false);
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule, PlainControl],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<input brnFieldBinding [formControl]="control" />
			<brn-test-plain-control />
		</div>
	`,
})
class SeparateViewHost {
	public readonly control = new FormControl('', { validators: Validators.required });
}

describe('a forms binding released by a plain control in a separate OnPush view', () => {
	it('follows its control again once the plain control is gone', async () => {
		const view = await render(SeparateViewHost);
		const plain = view.fixture.debugElement.query((node) => node.providerTokens.includes(PlainControl))
			.componentInstance as PlainControl;
		plain.shown.set(true);
		await view.fixture.whenStable();
		plain.shown.set(false);
		await view.fixture.whenStable();

		view.fixture.componentInstance.control.markAsTouched();
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');
	});
});

@Component({
	selector: 'brn-test-bare-search',
	imports: [BrnFieldImports],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BareSearch), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnFieldBinding />
	`,
})
class BareSearch implements ControlValueAccessor {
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
	selector: 'brn-test-bound-wrapper',
	imports: [ReactiveFormsModule, BareSearch],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-bare-search [formControl]="control" />
	`,
})
class BoundWrapper {
	public readonly control = new FormControl('', { validators: Validators.required });
}

@Component({
	imports: [BrnFieldImports, BoundWrapper],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<brn-test-bound-wrapper />
			@if (shown()) {
				<input brnFieldControl data-testid="plain" />
			}
		</div>
	`,
})
class WrapperHost {
	public readonly shown = signal(false);
}

describe('a forms binding in a separate OnPush view released by a plain control of its field', () => {
	it('is offered the source again when the plain control leaves, and shows its error once touched', async () => {
		const view = await render(WrapperHost, { autoDetectChanges: true });
		const wrapper = view.fixture.debugElement.query((node) => node.providerTokens.includes(BoundWrapper))
			.componentInstance as BoundWrapper;
		view.fixture.componentInstance.shown.set(true);
		await view.fixture.whenStable();
		view.fixture.componentInstance.shown.set(false);
		await view.fixture.whenStable();

		wrapper.control.markAsTouched();
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');
	});
});
