import { ChangeDetectionStrategy, Component, forwardRef, signal } from '@angular/core';
import {
	type ControlValueAccessor,
	FormControl,
	NG_VALUE_ACCESSOR,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

@Component({
	selector: 'brn-test-inner-input',
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnFieldControl />
	`,
})
class InnerInput {}

@Component({
	selector: 'brn-test-search',
	imports: [BrnFieldImports, InnerInput],
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SearchInput), multi: true }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnFieldBinding>
			<brn-test-inner-input />
		</div>
	`,
})
class SearchInput implements ControlValueAccessor {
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
	selector: 'brn-test-wrapped',
	imports: [BrnFieldImports, ReactiveFormsModule, SearchInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-search [formControl]="control" />
	`,
})
class Wrapped {
	public readonly control = new FormControl('', { validators: Validators.required });
}

@Component({
	imports: [BrnFieldImports, Wrapped],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur" data-testid="field">
			<brn-test-wrapped />
			@if (shown()) {
				<input brnFieldControl />
			}
		</div>
	`,
})
class PageHost {
	public readonly shown = signal(false);
}

describe('a field that falls back to a nested control owned by an outer forms binding', () => {
	it('offers that binding the source again, and shows its error once touched', async () => {
		const view = await render(PageHost, { autoDetectChanges: true });
		const wrapped = view.fixture.debugElement.query((node) => node.providerTokens.includes(Wrapped))
			.componentInstance as Wrapped;
		view.fixture.componentInstance.shown.set(true);
		await view.fixture.whenStable();
		view.fixture.componentInstance.shown.set(false);
		await view.fixture.whenStable();

		wrapped.control.markAsTouched();
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');
	});
});
