import { computed, Directive, inject, input } from '@angular/core';
import { BrnIds, brnOptional, type BrnUnset } from '@spartan-ng/brain/core';

@Directive({
	selector: '[brnCommandGroupLabel]',
	exportAs: 'brnCommandGroupLabel',
	host: {
		'aria-hidden': 'true',
		'[id]': 'id()',
	},
})
export class BrnCommandGroupLabel {
	private readonly _generatedId = inject(BrnIds).next('brn-command-group-label-');
	public readonly idInput = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'id',
		transform: brnOptional,
	});
	public readonly id = computed(() => this.idInput() ?? this._generatedId);
}
