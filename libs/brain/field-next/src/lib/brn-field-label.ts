import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	isDevMode,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { BrnIds } from '@spartan-ng/brain/core';
import { brnFieldControlById, brnFieldLabelInteractive } from './brn-field-dom';
import { BRN_FIELD_PART_HOST, brnFieldPart } from './brn-field-part';
import { BRN_FIELD, BRN_LABELABLE } from './brn-field-token';
import { brnFieldRegisteredDisabled } from './model/brn-field-control-views';

const ID_PREFIX = 'brn-field-label';
const LABEL_TAG = 'LABEL';
const MULTI_CLICK = 1;
const NATIVE_MISMATCH =
	'brnFieldLabel expected a <label> element because `nativeLabel` is true. A non-<label> has no native label association, so `for` will not work. Use a <label>, or set `nativeLabel` to false.';
const NON_NATIVE_MISMATCH =
	'brnFieldLabel expected a non-<label> element because `nativeLabel` is false. A <label> keeps its native behaviour, which can cause unexpected pointer behaviour. Use a non-<label>, or set `nativeLabel` to true.';

@Directive({
	selector: '[brnFieldLabel]',
	exportAs: 'brnFieldLabel',
	host: {
		...BRN_FIELD_PART_HOST,
		'[id]': 'labelId()',
		'[attr.for]': 'htmlFor()',
		'(mousedown)': '_pressed($event)',
		'(click)': '_clicked($event)',
		'(pointerdown)': '_pointerDown($event)',
	},
})
export class BrnFieldLabel implements OnChanges, OnInit {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });
	private readonly _generatedId = inject(BrnIds).next(ID_PREFIX);
	private readonly _field = inject(BRN_FIELD, { optional: true });
	private readonly _part = brnFieldPart(() =>
		this._field === null ? false : brnFieldRegisteredDisabled(this._field.state()),
	);
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._labelable?.send({ type: 'label-unregistered', id: this.labelId() });
	});

	public readonly id = input<string | null>(null);
	public readonly for = input<string | null>(null);
	public readonly nativeLabel = input<boolean, unknown>(true, { transform: booleanAttribute });

	public readonly marks = this._part.marks;
	public readonly labelId = computed(() => this.id() ?? this._generatedId);
	public readonly controlId = computed(() => this.for() ?? this._labelable?.controlId() ?? null);
	public readonly htmlFor = computed(() => (this.nativeLabel() ? this.controlId() : null));

	constructor() {
		afterNextRender(() => {
			if (!isDevMode()) return;
			const isLabel = this._element.tagName === LABEL_TAG;
			if (this.nativeLabel() && !isLabel) console.error(NATIVE_MISMATCH);
			if (!this.nativeLabel() && isLabel) console.error(NON_NATIVE_MISMATCH);
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnFieldLabel>): void {
		const id = changes.id;
		if (id === undefined || id.firstChange) return;
		this._labelable?.send({ type: 'label-unregistered', id: id.previousValue ?? this._generatedId });
		this._labelable?.send({ type: 'label-registered', id: this.labelId() });
	}

	ngOnInit(): void {
		this._labelable?.send({ type: 'label-registered', id: this.labelId() });
	}

	protected _pressed(event: MouseEvent): void {
		if (!this.nativeLabel() || brnFieldLabelInteractive(event)) return;
		if (!event.defaultPrevented && event.detail > MULTI_CLICK) event.preventDefault();
	}

	protected _clicked(event: MouseEvent): void {
		if (this.nativeLabel() || brnFieldLabelInteractive(event)) return;
		if (!event.defaultPrevented && event.detail > MULTI_CLICK) event.preventDefault();
		const controlId = this.controlId();
		if (controlId === null) return;
		brnFieldControlById(this._element, controlId)?.focus({ focusVisible: true } as FocusOptions);
	}

	protected _pointerDown(event: PointerEvent): void {
		if (!this.nativeLabel()) event.preventDefault();
	}
}
