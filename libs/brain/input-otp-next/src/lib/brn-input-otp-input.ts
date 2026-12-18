import {
	afterNextRender,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnInit,
	untracked,
} from '@angular/core';
import { brnFocusStaysInside, brnOptional, type BrnUnset } from '@spartan-ng/brain/core';
import {
	brnInputOtpClipboard,
	brnInputOtpKey,
	brnInputOtpPreceding,
	brnInputOtpStop,
	brnInputOtpWarnFirstLabel,
} from './brn-input-otp-dom';
import { brnInputOtpHandled, type BrnInputOtpSlotRef, injectBrnInputOtp } from './brn-input-otp-token';
import {
	brnInputOtpSlotIndex,
	brnInputOtpSlotMarks,
	brnInputOtpSlotTabIndex,
	brnInputOtpSlotText,
} from './model/brn-input-otp-views';

@Directive({
	selector: 'input[brnInputOtpInput]',
	exportAs: 'brnInputOtpInput',
	host: {
		'[attr.id]': 'slotId()',
		'[value]': 'text()',
		'[attr.type]': 'type() ?? (_root.mask() ? "password" : "text")',
		'[attr.inputmode]': '_root.inputMode()',
		'[attr.autocomplete]': 'index() === 0 ? _root.autoComplete() : "off"',
		autocorrect: 'off',
		spellcheck: 'false',
		'[attr.enterkeyhint]': 'index() === _root.length() - 1 ? "done" : "next"',
		'[attr.maxlength]': 'index() === 0 ? _root.length() : null',
		'[attr.tabindex]': 'tabIndex()',
		'[disabled]': '_root.disabled()',
		'[attr.form]': '_root.form() ?? null',
		'[attr.pattern]': '_root.slotPattern()',
		'[readOnly]': '_root.readonly()',
		'[required]': '_root.required()',
		'[attr.placeholder]': 'placeholderChar()',
		'[attr.aria-label]': 'label()',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.aria-invalid]': '!_root.disabled() && _root.invalid() ? "true" : null',
		'[attr.data-index]': 'index()',
		'[attr.data-complete]': 'marks().complete',
		'[attr.data-disabled]': 'marks().disabled',
		'[attr.data-readonly]': 'marks().readonly',
		'[attr.data-required]': 'marks().required',
		'[attr.data-touched]': 'marks().touched',
		'[attr.data-dirty]': 'marks().dirty',
		'[attr.data-filled]': 'marks().filled',
		'[attr.data-focused]': 'marks().focused',
		'[attr.data-valid]': 'marks().valid',
		'[attr.data-invalid]': 'marks().invalid',
		'[attr.data-active]': 'marks().active',
		'[attr.data-placeholder]': 'marks().placeholder',
		'(mousedown)': '_pressed($event)',
		'(focus)': '_focused($event)',
		'(blur)': '_blurred($event)',
		'(compositionstart)': '_root.send({ type: "composition-started", slot: this })',
		'(compositionend)': '_compositionEnded($event)',
		'(input)': '_typed($event)',
		'(keydown)': '_keyPressed($event)',
		'(paste)': '_pasted($event)',
	},
})
export class BrnInputOtpInput implements BrnInputOtpSlotRef, OnInit {
	protected readonly _root = injectBrnInputOtp('BrnInputOtpInput');
	public readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

	public readonly type = input<string | undefined, BrnUnset<string>>(undefined, { transform: brnOptional });
	public readonly ariaLabel = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-label',
		transform: brnOptional,
	});
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});

	public readonly index = computed(() => brnInputOtpSlotIndex(this._root.state(), this));
	public readonly text = computed(() => brnInputOtpSlotText(this._root.state(), this, this._root.value()));
	public readonly marks = computed(() =>
		brnInputOtpSlotMarks(this._root.state(), this, this._root.facts(), this._root.placeholder() !== null),
	);
	public readonly slotId = computed(() => {
		const index = this.index();
		const id = this._root.controlId();
		return index <= 0 ? id : `${id}-${index + 1}`;
	});
	public readonly tabIndex = computed(() =>
		brnInputOtpSlotTabIndex(this._root.state(), this, this._root.value(), this._root.length()),
	);
	public readonly label = computed(() => (this.index() === 0 ? null : (this.ariaLabel() ?? null)));
	public readonly labelledBy = computed(() =>
		this.label() === null ? (this.ariaLabelledby() ?? this._root.slotLabelledBy()) : null,
	);
	public readonly placeholderChar = computed(() => {
		const placeholder = this._root.placeholder();
		if (placeholder === null || this.marks().filled === '') return null;
		return placeholder;
	});
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._root.send({ type: 'slot-removed', slot: this });
	});
	protected readonly _rendered = afterNextRender(() => {
		const first = this.index() === 0 && this.ariaLabel() !== undefined;
		if (first && (this.element.labels?.length ?? 0) === 0 && untracked(this._root.slotLabelledBy) === null) {
			brnInputOtpWarnFirstLabel();
		}
	});

	ngOnInit(): void {
		const state = untracked(this._root.state);
		const others = state.kind === 'destroyed' ? [] : state.slots;
		this._root.send({ type: 'slot-added', slot: this, index: brnInputOtpPreceding(this.element, others) });
	}

	protected _pressed(event: MouseEvent): void {
		const outcome = this._root.send({ type: 'slot-pressed', slot: this, prevented: event.defaultPrevented });
		if (brnInputOtpHandled(outcome)) event.preventDefault();
	}

	protected _focused(event: FocusEvent): void {
		this._root.send({ type: 'slot-focused', slot: this, prevented: event.defaultPrevented });
	}

	protected _blurred(event: FocusEvent): void {
		const inside = brnFocusStaysInside(this._root.element, event);
		this._root.send({ type: 'slot-blurred', slot: this, inside, prevented: event.defaultPrevented });
	}

	protected _typed(event: Event): void {
		this._root.send({ type: 'slot-typed', slot: this, text: this.element.value, cause: event });
	}

	protected _compositionEnded(event: CompositionEvent): void {
		this._root.send({ type: 'composition-ended', slot: this, text: this.element.value, cause: event });
	}

	protected _keyPressed(event: KeyboardEvent): void {
		if (event.defaultPrevented) return;
		const outcome = this._root.send({
			type: 'slot-key-pressed',
			slot: this,
			key: brnInputOtpKey(event, this.element),
			cause: event,
		});
		if (brnInputOtpHandled(outcome)) brnInputOtpStop(event);
	}

	protected _pasted(event: ClipboardEvent): void {
		if (event.defaultPrevented) return;
		const outcome = this._root.send({
			type: 'slot-pasted',
			slot: this,
			clipboard: brnInputOtpClipboard(event),
			cause: event,
		});
		if (brnInputOtpHandled(outcome)) event.preventDefault();
	}
}
