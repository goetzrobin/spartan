import { ChangeDetectionStrategy, Component, forwardRef, signal } from '@angular/core';
import {
	type ControlValueAccessor,
	FormControl,
	NG_VALUE_ACCESSOR,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnField, BrnFieldImports } from '../index';

@Component({
	selector: 'brn-test-toggled-input',
	imports: [BrnFieldImports],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ToggledInput), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<input brnFieldControl />
		}
	`,
})
class ToggledInput implements ControlValueAccessor {
	public readonly shown = signal(true);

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
	selector: 'brn-test-empty-input',
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => EmptyInput), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '',
})
class EmptyInput implements ControlValueAccessor {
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
	imports: [BrnFieldImports, ReactiveFormsModule, ToggledInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm>
			<div brnField data-testid="field">
				<brn-test-toggled-input brnFieldBinding [formControl]="control" />
			</div>
			<button type="submit">Submit</button>
		</form>
	`,
})
class ToggledHost {
	public readonly control = new FormControl('', { validators: Validators.required });
}

async function hideInner(view: Awaited<ReturnType<typeof render<ToggledHost>>>): Promise<void> {
	const inner = view.fixture.debugElement.query((node) => node.providerTokens.includes(ToggledInput))
		.componentInstance as ToggledInput;
	inner.shown.set(false);
	await view.fixture.whenStable();
}

describe('a value accessor that removes its inner field control while its outer binding holds the field', () => {
	it('keeps the error a form submit revealed', async () => {
		const view = await render(ToggledHost);
		fireEvent.click(screen.getByText('Submit'));
		await view.fixture.whenStable();
		const field = screen.getByTestId('field');
		expect(field).toHaveAttribute('data-invalid');

		await hideInner(view);
		expect(field).toHaveAttribute('data-invalid');
	});

	it('keeps the error a validate call revealed', async () => {
		const view = await render(ToggledHost);
		view.fixture.debugElement
			.query((node) => node.providerTokens.includes(BrnField))
			.injector.get(BrnField)
			.validateNow();
		await view.fixture.whenStable();
		const field = screen.getByTestId('field');
		expect(field).toHaveAttribute('data-invalid');

		await hideInner(view);
		expect(field).toHaveAttribute('data-invalid');
	});
});

@Component({
	selector: 'brn-test-late-input',
	imports: [BrnFieldImports],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => LateInput), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<input brnFieldControl />
		}
	`,
})
class LateInput implements ControlValueAccessor {
	public readonly shown = signal(false);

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
	selector: 'brn-test-late-owner',
	imports: [BrnFieldImports, ReactiveFormsModule, LateInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-late-input brnFieldBinding [formControl]="control" />
	`,
})
class LateOwner {
	public readonly control = new FormControl('', { validators: Validators.required });
}

@Component({
	imports: [BrnFieldImports, ReactiveFormsModule, LateOwner, EmptyInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			<brn-test-empty-input brnFieldBinding [formControl]="first" />
			<brn-test-late-owner />
		</div>
	`,
})
class TwoAccessorsHost {
	public readonly first = new FormControl('');
}

describe('a field whose inner control registers under a second outer binding', () => {
	it('hands the source to that binding, which then reveals its own error', async () => {
		const view = await render(TwoAccessorsHost, { autoDetectChanges: true });
		const inner = view.fixture.debugElement.query((node) => node.providerTokens.includes(LateInput))
			.componentInstance as LateInput;
		inner.shown.set(true);
		await view.fixture.whenStable();

		view.fixture.debugElement
			.query((node) => node.providerTokens.includes(BrnField))
			.injector.get(BrnField)
			.validateNow();
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');
	});
});
