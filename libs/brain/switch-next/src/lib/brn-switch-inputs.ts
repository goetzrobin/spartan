import { ChangeDetectionStrategy, Component, type ElementRef, inject, untracked, viewChild } from '@angular/core';
import { BRN_FORM_CONTROL, BrnFormControlInput, type BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import { BrnSwitchProgram } from './brn-switch-program';
import { injectBrnSwitch } from './brn-switch-token';

@Component({
	selector: 'brn-switch-inputs',
	imports: [BrnFormControlInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.display]': '"contents"',
	},
	template: `
		@let submission = _switch.submission();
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
			[checked]="_switch.checked()"
			[attr.checked]="_switch.checked() ? '' : null"
			[attr.value]="_switch.value()"
			(click)="_clicked($event)"
			(focus)="_focused()"
		/>
	`,
})
export class BrnSwitchInputs {
	protected readonly _switch = injectBrnSwitch('BrnSwitchInputs');
	protected readonly _control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<boolean>;

	private readonly _program = inject(BrnSwitchProgram);

	public readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

	protected _clicked(event: MouseEvent): void {
		event.preventDefault();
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
