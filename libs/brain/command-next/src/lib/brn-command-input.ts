import { computed, Directive, ElementRef, inject, input } from '@angular/core';
import { BrnIds, brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import { injectBrnCommand } from './brn-command-token';

@Directive({
	selector: 'input[brnCommandInput]',
	exportAs: 'brnCommandInput',
	host: {
		type: 'text',
		role: 'combobox',
		autocomplete: 'off',
		autocorrect: 'off',
		spellcheck: 'false',
		'aria-autocomplete': 'list',
		'aria-expanded': 'true',
		'[id]': '_id()',
		'[value]': '_command.inputValue()',
		'[disabled]': '_command.disabled()',
		'[attr.aria-controls]': '_command.listId()',
		'[attr.aria-activedescendant]': '_command.activeDescendant()',
		'(input)': '_edited($event)',
		'(compositionend)': '_composed()',
		'(keydown)': '_command.inputKeyPressed($event)',
		'(blur)': '_command.inputBlurred()',
	},
})
export class BrnCommandInput {
	protected readonly _command = injectBrnCommand('brnCommandInput');
	private readonly _element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnIds).next('brn-command-input-');

	public readonly id = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	protected readonly _id = computed(() => this.id() ?? this._generatedId);

	protected _edited(event: Event): void {
		this._command.inputEdited(this._element.value, event instanceof InputEvent && event.isComposing);
	}

	protected _composed(): void {
		this._command.compositionEnded(this._element.value);
	}
}
