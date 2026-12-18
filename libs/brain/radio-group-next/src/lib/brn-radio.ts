import { ChangeDetectionStrategy, Component, computed, type ElementRef, inject, input, viewChild } from '@angular/core';
import { brnOptional } from '@spartan-ng/brain/core';
import { BrnRadioButton } from './brn-radio-button';
import { BrnRadioInput } from './brn-radio-input';
import { BrnRadioRoot } from './brn-radio-root';

@Component({
	selector: 'brn-radio',
	exportAs: 'brnRadio',
	imports: [BrnRadioButton, BrnRadioInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnRadioRoot,
			inputs: [
				'value',
				'disabled',
				'readonly',
				'required',
				'id',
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
		<button #radio brnRadioButton [class]="class()">
			<ng-content />
		</button>
		<brn-radio-input />
	`,
})
export class BrnRadio<T = unknown> {
	protected readonly _root = inject<BrnRadioRoot<T>>(BrnRadioRoot, { self: true });

	public readonly class = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
	public readonly hostStyles = input<string>('display: contents');

	public readonly radio = viewChild.required<ElementRef<HTMLButtonElement>>('radio');
	private readonly _input = viewChild.required(BrnRadioInput);
	public readonly input = computed(() => this._input().input());
	public readonly checked = this._root.checked;
	public readonly disabled = this._root.disabled;
}
