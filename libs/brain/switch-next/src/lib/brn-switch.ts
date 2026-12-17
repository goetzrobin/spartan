import { ChangeDetectionStrategy, Component, computed, type ElementRef, inject, input, viewChild } from '@angular/core';
import { brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { BrnSwitchButton } from './brn-switch-button';
import { BrnSwitchInputs } from './brn-switch-inputs';
import { BrnSwitchRoot } from './brn-switch-root';

@Component({
	selector: 'brn-switch',
	exportAs: 'brnSwitch',
	imports: [BrnSwitchButton, BrnSwitchInputs],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnSwitchRoot,
			inputs: [
				'size',
				'value',
				'uncheckedValue',
				'forceInvalid',
				'toggleOnEnter',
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
		<button #switch brnSwitchButton [class]="class()">
			<ng-content />
		</button>
		<brn-switch-inputs />
	`,
})
export class BrnSwitch {
	private readonly _root = inject(BrnSwitchRoot, { self: true });

	public readonly class = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly hostStyles = input<string>('display: contents');

	public readonly switch = viewChild.required<ElementRef<HTMLButtonElement>>('switch');
	private readonly _inputs = viewChild.required(BrnSwitchInputs);
	public readonly input = computed(() => this._inputs().input());
	public readonly checked = this._root.checked;
	public readonly disabled = this._root.disabled;
	public readonly controlState = this._root.controlState;
	public readonly labelableId = this._root.labelableId;

	public toggle(): void {
		this._root.toggle();
	}

	public setChecked(checked: boolean): void {
		this._root.setChecked(checked);
	}
}
