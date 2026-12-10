import { Directive, computed, inject, input } from '@angular/core';
import { BrnPopoverIds } from '@spartan-ng/brain/popover-next';

@Directive({
	selector: '[brnMenuItemShortcut]',
	exportAs: 'brnMenuItemShortcut',
	host: {
		'[id]': 'shortcutId()',
		'aria-hidden': 'true',
	},
})
export class BrnMenuItemShortcut {
	public readonly id = input<string | undefined>(undefined);
	public readonly keys = input<string | undefined>(undefined, { alias: 'brnMenuItemShortcutKeys' });

	private readonly _generatedId = inject(BrnPopoverIds).next('menu-item-shortcut');
	public readonly shortcutId = computed(() => this.id() ?? this._generatedId);
}
