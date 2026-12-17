import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideMinus } from '@ng-icons/lucide';
import {
	BrnCheckboxButton,
	BrnCheckboxIndicator,
	BrnCheckboxIndicatorPresence,
	BrnCheckboxInputs,
	BrnCheckboxRoot,
} from '@spartan-ng/brain/checkbox-next';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';

@Component({
	selector: 'hlm-checkbox',
	exportAs: 'hlmCheckbox',
	imports: [BrnCheckboxButton, BrnCheckboxInputs, BrnCheckboxIndicator, BrnCheckboxIndicatorPresence, NgIcon],
	viewProviders: [provideIcons({ lucideCheck, lucideMinus })],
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
		'data-slot': 'checkbox',
		class: 'peer contents',
	},
	template: `
		<button brnCheckboxButton [class]="_computedClass()">
			<span
				*brnCheckboxIndicatorPresence
				brnCheckboxIndicator
				data-slot="checkbox-indicator"
				class="spartan-checkbox-indicator flex items-center justify-center text-current transition-none"
			>
				<ng-icon [name]="_icon()" />
			</span>
		</button>
		<brn-checkbox-inputs />
	`,
})
export class HlmCheckbox {
	private readonly _root = inject(BrnCheckboxRoot, { self: true });

	public readonly userClass = input<ClassValue>('', { alias: 'class' });

	public readonly checked = this._root.checked;
	public readonly indeterminate = this._root.indeterminate;

	protected readonly _icon = computed(() => (this._root.indeterminate() ? 'lucideMinus' : 'lucideCheck'));
	protected readonly _computedClass = computed(() =>
		hlm(
			'spartan-checkbox peer shrink-0 cursor-default outline-none disabled:cursor-not-allowed disabled:opacity-50',
			this.userClass(),
		),
	);

	public toggle(): void {
		this._root.toggle();
	}

	public setChecked(checked: boolean): void {
		this._root.setChecked(checked);
	}
}
