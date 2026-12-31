import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	ElementRef,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';
import { injectBrnSelectFilterPart } from './brn-select-filter-part';

@Directive({
	selector: 'input[brnSelectInput]',
	exportAs: 'brnSelectInput',
	host: {
		type: 'text',
		role: 'searchbox',
		inputmode: 'search',
		name: 'search',
		form: 'brn-select-input-no-form',
		autocomplete: 'off',
		autocorrect: 'off',
		autocapitalize: 'none',
		spellcheck: 'false',
		'[id]': 'inputId()',
		'[value]': '_store.query()',
		'[disabled]': '_disabled()',
		'[attr.aria-controls]': '_store.controlsId()',
		'[attr.aria-activedescendant]': '_activeDescendant()',
		'[attr.data-highlighted]': '_store.inputHighlighted() ? "" : null',
		'(input)': 'onInput()',
		'(focus)': 'onFocusChange(true)',
		'(blur)': 'onFocusChange(false)',
	},
})
export class BrnSelectInput {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _store = injectBrnSelectFilterPart('brnSelectInput');
	public readonly element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	private readonly _generatedId = inject(BrnIds).next('brn-select-input-');
	public readonly inputId = computed(() => this.id() ?? this._generatedId);
	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());

	protected readonly _activeDescendant = computed(() => this._store.highlighted()?.element.id || null);

	protected onFocusChange(focused: boolean): void {
		this._store.send({ type: 'input-focus-changed', focused });
	}

	protected onInput(): void {
		this._store.send({ type: 'query-edited', value: this.element.value });
	}
}

@Directive({
	selector: 'button[brnSelectClear]',
	exportAs: 'brnSelectClear',
	host: {
		type: 'button',
		tabindex: '-1',
		'aria-hidden': 'true',
		'[hidden]': '_store.query() === ""',
		'[disabled]': '_disabled()',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'(mousedown)': '$event.preventDefault()',
		'(click)': 'onClick()',
	},
})
export class BrnSelectClear {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _store = injectBrnSelectFilterPart('brnSelectClear');
	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());

	protected onClick(): void {
		if (this._disabled()) return;
		this._store.send({ type: 'clear-pressed' });
	}
}

@Component({
	selector: '[brnSelectEmpty],brn-select-empty',
	exportAs: 'brnSelectEmpty',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
	template: '@if (_store.nothingMatches()) {<ng-content />}',
})
export class BrnSelectEmpty {
	protected readonly _store = injectBrnSelectFilterPart('brnSelectEmpty');
}
