import { ChangeDetectionStrategy, Component, type ElementRef, inject, untracked, viewChild } from '@angular/core';
import { BRN_FORM_CONTROL, BrnFormControlInput, type BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { BrnCheckboxProgram } from './brn-checkbox-program';
import { injectBrnCheckbox } from './brn-checkbox-token';

@Component({
	selector: 'brn-checkbox-inputs',
	imports: [BrnFormControlInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		@let submission = _checkbox.submission();
		@if (submission.kind === 'unchecked') {
			<input
				type="hidden"
				[attr.form]="_control.form()"
				[attr.name]="submission.name"
				[attr.value]="submission.value"
				[disabled]="_control.disabled()"
			/>
		}
		<input
			#input
			brnFormControlInput
			type="checkbox"
			[brnFormControlInputNamed]="_checkbox.role().kind !== 'parent'"
			[checked]="_checkbox.checked()"
			[indeterminate]="_checkbox.indeterminate()"
			[attr.checked]="_checkbox.checked() ? '' : null"
			[attr.value]="_checkbox.inputValue()"
			(click)="_clicked($event)"
			(focus)="_focused()"
		/>
	`,
})
export class BrnCheckboxInputs {
	protected readonly _checkbox = injectBrnCheckbox('BrnCheckboxInputs');
	protected readonly _control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<boolean>;

	private readonly _program = inject(BrnCheckboxProgram);

	public readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

	protected _clicked(event: MouseEvent): void {
		event.preventDefault();
		event.stopPropagation();
		this._program.send({
			type: 'native-input-clicked',
			checked: untracked(() => this._control.value()),
			cause: event,
		});
	}

	protected _focused(): void {
		this._program.send({ type: 'native-input-focused' });
	}
}
