import { computed, Directive, forwardRef, inject, input } from '@angular/core';
import { BrnIds, brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { BRN_COMMAND_LIST, type BrnCommandListRef, injectBrnCommand } from './brn-command-token';

@Directive({
	selector: '[brnCommandList]',
	exportAs: 'brnCommandList',
	providers: [{ provide: BRN_COMMAND_LIST, useExisting: forwardRef(() => BrnCommandList) }],
	host: {
		role: 'listbox',
		tabindex: '-1',
		'[id]': 'id()',
		'[attr.aria-label]': 'label()',
	},
})
export class BrnCommandList implements BrnCommandListRef {
	protected readonly _command = injectBrnCommand('brnCommandList');
	private readonly _generatedId = inject(BrnIds).next('brn-command-list-');

	public readonly idInput = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'id',
		transform: brnOptional,
	});
	public readonly label = input<string>('Suggestions');
	public readonly id = computed(() => this.idInput() ?? this._generatedId);
}
