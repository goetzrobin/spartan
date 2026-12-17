import { ChangeDetectionStrategy, ChangeDetectorRef, Component, forwardRef, inject, viewChild } from '@angular/core';
import {
	type ControlValueAccessor,
	FormControl,
	NG_VALUE_ACCESSOR,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { BrnFieldImports } from '../index';
import { BrnFieldBinding } from './brn-field-binding';

@Component({
	selector: 'brn-test-host',
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnFieldControl [formControl]="ctrl" data-testid="input" />
	`,
})
class TestHostComponent {
	public ctrl = new FormControl('initial');
	public readonly binding = viewChild(BrnFieldBinding);
}

@Component({
	selector: 'brn-test-host-swap',
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnFieldControl [formControl]="ctrl" data-testid="input" />
	`,
})
class TestHostSwapComponent {
	public ctrl = new FormControl('first');
	private readonly _cdr = inject(ChangeDetectorRef);

	swap(newCtrl: FormControl) {
		this.ctrl = newCtrl;
		this._cdr.markForCheck();
	}
}

@Component({
	selector: 'brn-test-host-validation',
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input brnFieldControl [formControl]="ctrl" data-testid="input" />
	`,
})
class TestHostValidationComponent {
	public ctrl = new FormControl('', [Validators.required]);
}

@Component({
	selector: 'brn-test-label-for',
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<label brnFieldLabel>Test Label</label>
			<input brnFieldControl [formControl]="ctrl" />
		</div>
	`,
})
class TestLabelForComponent {
	public ctrl = new FormControl('');
}

@Component({
	selector: 'brn-test-label-for-without-control',
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField>
			<label brnFieldLabel>Test Label</label>
			<input brnFieldControl />
		</div>
	`,
})
class TestLabelForWithoutControlComponent {}

@Component({
	selector: 'brn-test-cva-input',
	imports: [BrnFieldImports],
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => TestCvaInputComponent),
			multi: true,
		},
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField validationMode="onBlur">
			<label brnFieldLabel>Test Label</label>
			<input brnFieldControl id="cva-input-id" />
		</div>
	`,
})
class TestCvaInputComponent implements ControlValueAccessor {
	public readonly binding = viewChild(BrnFieldBinding);

	writeValue(): void {
		return undefined;
	}
	registerOnChange(): void {
		return undefined;
	}
	registerOnTouched(): void {
		return undefined;
	}
}

@Component({
	selector: 'brn-test-cva-host',
	imports: [TestCvaInputComponent, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-cva-input [formControl]="ctrl" />
	`,
})
class TestCvaHostComponent {
	public ctrl = new FormControl('', [Validators.required]);
	public readonly testCvaInputComponent = viewChild(TestCvaInputComponent);
}

@Component({
	selector: 'brn-test-cva-host-without-control',
	imports: [TestCvaInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-cva-input />
	`,
})
class TestCvaHostWithoutControlComponent {}

describe('BrnFieldControl, 1.x brn-field-control.spec', () => {
	describe('the forms adapter', () => {
		it('should create a state tracker when the control becomes available [old-fld-1]', async () => {
			const { fixture } = await render(TestHostComponent);
			fixture.detectChanges();
			const binding = fixture.componentInstance.binding();
			expect(binding?.formsStyle()).toBe('reactive');
			expect(binding?.forms()).toMatchObject({ status: 'valid', touched: false, dirty: false });
		});

		it('should expose dirty state from the underlying form control [old-fld-2]', async () => {
			const { fixture, getByTestId } = await render(TestHostValidationComponent);
			await fixture.whenStable();
			const input = getByTestId('input');
			expect(input).not.toHaveAttribute('data-dirty');
			fixture.componentInstance.ctrl.markAsDirty();
			fixture.componentInstance.ctrl.updateValueAndValidity();
			fixture.detectChanges();
			await fixture.whenStable();
			expect(input).toHaveAttribute('data-dirty', '');
		});

		it('should expose touched state from the underlying form control [old-fld-3]', async () => {
			const { fixture, getByTestId } = await render(TestHostValidationComponent);
			await fixture.whenStable();
			const input = getByTestId('input');
			expect(input).not.toHaveAttribute('data-touched');
			fixture.componentInstance.ctrl.markAsTouched();
			fixture.componentInstance.ctrl.updateValueAndValidity();
			fixture.detectChanges();
			await fixture.whenStable();
			expect(input).toHaveAttribute('data-touched', '');
		});

		it('should expose invalid state from the underlying form control [old-fld-4]', async () => {
			const { fixture, getByTestId } = await render(TestHostValidationComponent);
			await fixture.whenStable();
			const input = getByTestId('input');
			expect(input).not.toHaveAttribute('data-invalid');
			fixture.componentInstance.ctrl.markAsTouched();
			fixture.componentInstance.ctrl.updateValueAndValidity();
			fixture.detectChanges();
			await fixture.whenStable();
			expect(input).toHaveAttribute('data-invalid', '');
			expect(input).toHaveAttribute('data-matches-spartan-invalid', 'true');
			expect(input).toHaveAttribute('aria-invalid', 'true');
		});

		it('should update tracker when formControl binding changes to a new instance [old-fld-5, ng-fld-3]', async () => {
			const { fixture, getByTestId } = await render(TestHostSwapComponent);
			await fixture.whenStable();
			const input = getByTestId('input');
			const newCtrl = new FormControl('', [Validators.required]);
			newCtrl.markAsTouched();
			newCtrl.markAsDirty();
			fixture.componentInstance.swap(newCtrl);
			fixture.detectChanges();
			await fixture.whenStable();
			expect(input).toHaveAttribute('data-dirty', '');
			expect(input).toHaveAttribute('data-touched', '');
			expect(input).toHaveAttribute('data-invalid', '');
		});

		it('should clear invalid state when swapping to a valid control [old-fld-6, ng-fld-3]', async () => {
			const { fixture, getByTestId } = await render(TestHostSwapComponent);
			fixture.componentInstance.swap(new FormControl('', [Validators.required]));
			fixture.detectChanges();
			await fixture.whenStable();
			const input = getByTestId('input');
			fixture.componentInstance.ctrl.markAsTouched();
			fixture.componentInstance.ctrl.updateValueAndValidity();
			fixture.detectChanges();
			expect(input).toHaveAttribute('data-invalid', '');
			fixture.componentInstance.swap(new FormControl('valid value'));
			fixture.detectChanges();
			await fixture.whenStable();
			expect(input).not.toHaveAttribute('data-invalid');
		});

		it('should create a state tracker for a field control whose host component is a Control Value Accessor [old-fld-7, ng-fld-1]', async () => {
			const { fixture } = await render(TestCvaHostComponent);
			await fixture.whenStable();
			const binding = fixture.componentInstance.testCvaInputComponent()?.binding();
			expect(binding?.forms()).toMatchObject({ status: 'invalid', touched: false });
			fixture.componentInstance.ctrl.markAsTouched();
			fixture.detectChanges();
			fixture.debugElement.query(By.directive(TestCvaInputComponent)).injector.get(ChangeDetectorRef).markForCheck();
			fixture.detectChanges();
			await fixture.whenStable();
			expect(fixture.debugElement.query(By.css('[brnField]')).nativeElement).toHaveAttribute('data-invalid', '');
		});
	});

	describe('automatic "for" attribute', () => {
		it('should render the correct for attribute when the control is bound on the input [old-fld-8]', async () => {
			const { fixture } = await render(TestLabelForComponent);
			await fixture.whenStable();
			const input = fixture.debugElement.query(By.css('input')).nativeElement as HTMLInputElement;
			const label = fixture.debugElement.query(By.css('label')).nativeElement as HTMLLabelElement;
			expect(input.id).toBeTruthy();
			expect(label).toHaveAttribute('for', input.id);
		});

		it('should render the correct for attribute when control is not bound on the input [old-fld-9]', async () => {
			const { fixture } = await render(TestLabelForWithoutControlComponent);
			await fixture.whenStable();
			const input = fixture.debugElement.query(By.css('input')).nativeElement as HTMLInputElement;
			const label = fixture.debugElement.query(By.css('label')).nativeElement as HTMLLabelElement;
			expect(input.id).toBeTruthy();
			expect(label).toHaveAttribute('for', input.id);
		});

		it('should render the correct for attribute when wrapped in a ControlValueAccessor host [old-fld-10, ng-fld-2]', async () => {
			const { fixture } = await render(TestCvaHostComponent);
			await fixture.whenStable();
			const input = fixture.debugElement.query(By.css('input')).nativeElement as HTMLInputElement;
			const label = fixture.debugElement.query(By.css('label')).nativeElement as HTMLLabelElement;
			expect(input.id).toBe('cva-input-id');
			expect(label).toHaveAttribute('for', 'cva-input-id');
		});

		it('should render the correct for attribute when wrapped in a ControlValueAccessor host without an assigned form control [old-fld-11, ng-fld-2]', async () => {
			const { fixture } = await render(TestCvaHostWithoutControlComponent);
			await fixture.whenStable();
			const input = fixture.debugElement.query(By.css('input')).nativeElement as HTMLInputElement;
			const label = fixture.debugElement.query(By.css('label')).nativeElement as HTMLLabelElement;
			expect(input.id).toBe('cva-input-id');
			expect(label).toHaveAttribute('for', 'cva-input-id');
		});
	});
});
