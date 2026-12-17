import { ChangeDetectionStrategy, Component, computed, type ElementRef, inject, input, viewChild } from '@angular/core';
import { brnOptional } from '@spartan-ng/brain/core';
import { BrnCheckboxButton } from './brn-checkbox-button';
import { BrnCheckboxInputs } from './brn-checkbox-inputs';
import { BrnCheckboxRoot } from './brn-checkbox-root';

@Component({
	selector: 'brn-checkbox',
	exportAs: 'brnCheckbox',
	imports: [BrnCheckboxButton, BrnCheckboxInputs],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnCheckboxRoot,
			inputs: [
				'indeterminate',
				'parent',
				'value',
				'uncheckedValue',
				'forceInvalid',
				'tabIndex',
				'aria-label',
				'aria-labelledby',
				'aria-describedby',
			],
		},
	],
	host: {
		'[style]': 'hostStyles()',
	},
	template: `
		<button #checkBox brnCheckboxButton [class]="class()">
			<ng-content />
		</button>
		<brn-checkbox-inputs />
	`,
})
export class BrnCheckbox {
	private readonly _root = inject(BrnCheckboxRoot, { self: true });

	public readonly class = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
	public readonly hostStyles = input<string>('display: contents');

	public readonly checkbox = viewChild.required<ElementRef<HTMLButtonElement>>('checkBox');
	private readonly _inputs = viewChild.required(BrnCheckboxInputs);
	public readonly input = computed(() => this._inputs().input());
	public readonly checked = this._root.checked;
	public readonly isChecked = this._root.checked;
	public readonly indeterminate = this._root.indeterminate;
	public readonly disabled = this._root.disabled;
	public readonly controlState = this._root.controlState;
	public readonly labelableId = this._root.labelableId;
	public readonly spartanInvalid = this._root.invalid;

	public toggle(): void {
		this._root.toggle();
	}

	public setChecked(checked: boolean): void {
		this._root.setChecked(checked);
	}
}
