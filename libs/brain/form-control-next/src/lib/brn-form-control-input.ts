import {
	DestroyRef,
	Directive,
	ElementRef,
	HostAttributeToken,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { brnBooleanOrTrue } from '@spartan-ng/brain/core';
import {
	BRN_VISUALLY_HIDDEN_INPUT,
	BRN_VISUALLY_HIDDEN_INPUT_GROWN,
	BRN_VISUALLY_HIDDEN_INPUT_PINNED,
} from './brn-form-control-dom';
import { BrnFormControlMembersRegistry } from './brn-form-control-members';
import { BRN_FORM_CONTROL } from './brn-form-control-token';
import { brnHiddenInputType } from './model/brn-form-control-member';

@Directive({
	selector: 'input[brnFormControlInput]',
	exportAs: 'brnFormControlInput',
	host: {
		'aria-hidden': 'true',
		tabindex: '-1',
		'[attr.name]': 'named() ? _control.name() : null',
		'[attr.form]': '_control.form()',
		'[attr.type]': '_type()',
		'[attr.autocomplete]': 'hiddenValue() ? (autoComplete() ?? null) : _staticAutoComplete',
		'[disabled]': '_control.disabled()',
		'[required]': '_control.required() && !valueElsewhere()',
		'[style]': '_style()',
		'(invalid)': 'onInvalid()',
	},
})
export class BrnFormControlInput implements OnInit {
	protected readonly _control = inject(BRN_FORM_CONTROL);
	private readonly _element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	private readonly _registry = inject(BrnFormControlMembersRegistry, { optional: true });
	private readonly _staticType = inject(new HostAttributeToken('type'), { optional: true });
	protected readonly _staticAutoComplete = inject(new HostAttributeToken('autocomplete'), { optional: true });

	public readonly named = input<boolean, unknown>(true, {
		alias: 'brnFormControlInputNamed',
		transform: brnBooleanOrTrue,
	});
	public readonly hiddenValue = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly focusable = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly autoComplete = input<string | null | undefined>(undefined);
	public readonly valueElsewhere = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _named = computed(() => this.named() && this._control.name() !== null);

	protected readonly _type = computed(() => {
		if (!this.hiddenValue()) return this._staticType;
		return brnHiddenInputType({
			inField: this._control.inField,
			named: this._control.name() !== null,
			autoCompleted: (this.autoComplete() ?? '') !== '',
			required: this._control.required(),
			focusable: this.focusable(),
		});
	});

	protected readonly _style = computed(() => {
		if (!this.hiddenValue() || this._named()) return BRN_VISUALLY_HIDDEN_INPUT;
		const grown = this._registry?.shape(this._element) === 'grown';
		return grown ? BRN_VISUALLY_HIDDEN_INPUT_GROWN : BRN_VISUALLY_HIDDEN_INPUT_PINNED;
	});

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._registry?.send({ type: 'member-unregistered', input: this._element });
		});
	}

	ngOnInit(): void {
		this._registry?.send({
			type: 'member-registered',
			input: this._element,
			role: this.hiddenValue() ? 'hidden-value' : 'native',
			owner: this._registry.ownerOf(this._control),
		});
	}

	protected onInvalid(): void {
		this._registry?.send({ type: 'invalid-reported', input: this._element });
	}
}
