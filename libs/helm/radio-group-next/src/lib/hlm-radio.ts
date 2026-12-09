import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
	BrnRadioButton,
	BrnRadioIndicator,
	BrnRadioIndicatorPresence,
	BrnRadioInput,
	BrnRadioRoot,
} from '@spartan-ng/brain/radio-group-next';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';

@Component({
	selector: 'hlm-radio',
	exportAs: 'hlmRadio',
	imports: [BrnRadioButton, BrnRadioInput, BrnRadioIndicator, BrnRadioIndicatorPresence],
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
		class: 'contents',
	},
	template: `
		<button
			brnRadioButton
			data-slot="radio-group-item"
			[class]="_computedClass()"
			[checked]="_root.checked()"
			[disabled]="_root.disabled()"
		>
			<span
				*brnRadioIndicatorPresence
				brnRadioIndicator
				data-slot="radio-group-indicator"
				class="spartan-radio-group-indicator"
			>
				<span class="spartan-radio-group-indicator-icon"></span>
			</span>
		</button>
		<brn-radio-input />
	`,
})
export class HlmRadio<T = unknown> {
	protected readonly _root = inject<BrnRadioRoot<T>>(BrnRadioRoot, { self: true });

	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	protected readonly _computedClass = computed(() =>
		hlm(
			'spartan-radio-group-item group/radio-group-item peer group-has-[:focus-visible]/field-label:not-data-checked:border-input group-has-[:focus-visible]/field-label:data-checked:border-primary relative aspect-square shrink-0 border outline-none group-has-[:focus-visible]/field-label:ring-0 after:absolute after:-inset-x-3 after:-inset-y-2 disabled:cursor-not-allowed disabled:opacity-50',
			this.userClass(),
		),
	);
}
