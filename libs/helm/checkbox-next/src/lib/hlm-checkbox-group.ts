import { computed, Directive, input } from '@angular/core';
import { BrnCheckboxGroup } from '@spartan-ng/brain/checkbox-next';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';

@Directive({
	selector: '[hlmCheckboxGroup],hlm-checkbox-group',
	exportAs: 'hlmCheckboxGroup',
	hostDirectives: [
		{
			directive: BrnCheckboxGroup,
			inputs: ['allValues', 'aria-labelledby', 'aria-describedby'],
		},
	],
	host: {
		'data-slot': 'checkbox-group',
		'[class]': '_computedClass()',
	},
})
export class HlmCheckboxGroup {
	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	protected readonly _computedClass = computed(() =>
		hlm('flex flex-col items-start gap-3 data-disabled:opacity-50', this.userClass()),
	);
}
