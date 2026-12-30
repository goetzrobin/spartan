import {
	type AfterViewChecked,
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import {
	BRN_HOST_ATTRIBUTE_OWNER,
	brnDefaultButtonType,
	brnFocusStaysInside,
	type BrnHostAttributes,
	BrnIds,
	brnKeepAttributes,
	brnOptional,
	brnOptionalBoolean,
	type BrnUnset,
} from '@spartan-ng/brain/core';
import { BRN_LABELABLE } from '@spartan-ng/brain/field-next';
import { brnLabelledBy, brnMergeDescribedBy } from '@spartan-ng/brain/form-control-next';
import {
	type BrnGestureRelease,
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnPressAction,
	type BrnPressInput,
	brnPressInput,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { brnSelectKeyHandled, brnSelectKeyPress } from './brn-select-keys';
import { injectBrnSelectStore } from './brn-select-parent';

const SOURCE_PREFIX = 'brn-select-trigger';
const ROLE = 'combobox';

@Directive({
	selector: 'button[brnSelectTrigger]',
	exportAs: 'brnSelectTrigger',
	providers: [{ provide: BRN_HOST_ATTRIBUTE_OWNER, useExisting: forwardRef(() => BrnSelectTrigger), multi: true }],
	host: {
		role: ROLE,
		'[attr.aria-haspopup]': '_select.filterable ? "dialog" : "listbox"',
		'[id]': 'triggerId()',
		'[attr.aria-expanded]': '_popover.isOpen()',
		'[attr.aria-controls]': '_controls()',
		'[attr.aria-readonly]': '_select.control.readonly() ? "true" : null',
		'[attr.aria-required]': '_select.control.required() ? "true" : null',
		'[attr.aria-invalid]': 'invalid() ? "true" : null',
		'[attr.aria-label]': 'ariaLabel()',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.aria-describedby]': 'describedBy()',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-pressed]': '_popover.isOpen() ? "" : null',
		'[attr.data-popup-side]': '_popupSide()',
		'[attr.data-placeholder]': '_select.placeholder() ? "" : null',
		'[attr.data-multiple]': '_select.multiple() ? "" : null',
		'[attr.data-readonly]': '_select.control.readonly() ? "" : null',
		'[attr.data-required]': '_select.control.required() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-touched]': '_select.control.touched() ? "" : null',
		'[attr.data-dirty]': '_select.control.dirty() ? "" : null',
		'[attr.data-valid]': '_select.control.valid() === true ? "" : null',
		'[attr.data-invalid]': '_select.control.invalid() ? "" : null',
		'[attr.data-matches-spartan-invalid]': '_select.control.invalid() ? "true" : null',
		'[attr.data-filled]': '_select.filled() ? "" : null',
		'[attr.data-focused]': '_select.control.focused() ? "" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.tabindex]': '_tabindex()',
		'(pointerdown)': 'onPointerDown($event)',
		'(mousedown)': 'onMouseDown($event)',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
		'(focus)': 'onFocus($event)',
		'(blur)': 'onBlur($event)',
	},
})
export class BrnSelectTrigger implements OnChanges, OnInit, AfterViewChecked, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly ariaLabel = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-label',
		transform: brnOptional,
	});
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});
	public readonly ariaInvalid = input<boolean | undefined, unknown>(undefined, {
		alias: 'aria-invalid',
		transform: (value) => (value === '' ? undefined : brnOptionalBoolean(value)),
	});

	protected readonly _select = injectBrnSelectStore('brnSelectTrigger');
	protected readonly _popover = inject(BrnPopover);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _labelable = inject(BRN_LABELABLE, { optional: true });
	private readonly _source = inject(BrnIds).next(SOURCE_PREFIX);
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
	});

	protected readonly _disabled = computed(() => this.disabled() || this._select.control.disabled());
	protected readonly _tabindex = computed(() => (this._disabled() ? -1 : 0));
	protected readonly _controls = computed(() => {
		if (!this._popover.isOpen()) return null;
		return this._select.filterable ? this._popover.contentId() : this._select.controlsId();
	});
	public readonly hostAttributes: BrnHostAttributes = {
		role: computed(() => ROLE),
		tabIndex: this._tabindex,
		disabled: this._disabled,
	};
	protected readonly _popupSide = computed(() =>
		this._popover.isOpen() || this._popover.endingStyle() ? (this._popover.api.placement()?.side ?? null) : null,
	);
	private readonly _ownId = computed(() => this.id() ?? this._select.control.controlId());
	public readonly triggerId = computed(() => this._cell.id() ?? this._ownId());
	public readonly invalid = computed(() => this.ariaInvalid() ?? this._select.control.invalid());
	private readonly _labelId = computed(
		() => this._select.control.labelId() ?? (this._select.labelled() ? this._select.labelId() : null),
	);
	public readonly labelledBy = computed(() =>
		brnLabelledBy(this.ariaLabel() ?? null, this.ariaLabelledby() ?? null, this._labelId()),
	);
	public readonly describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._select.control.fieldDescribedBy()),
	);

	constructor() {
		brnDefaultButtonType();
	}

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), toBrnTriggerId(this._ownId()));
		this._labelTargetNamed();
	}

	ngOnChanges(changes: SimpleChanges<BrnSelectTrigger>): void {
		if (changes.id?.firstChange === false) this.renamed();
	}

	public renamed(): void {
		this._cell.rename(toBrnTriggerId(untracked(this._ownId)));
		this._labelTargetNamed();
	}

	ngAfterViewChecked(): void {
		const disabled = this._disabled() ? '' : null;
		brnKeepAttributes(this._element, {
			disabled,
			'data-disabled': disabled,
			tabindex: `${this._tabindex()}`,
		});
	}

	ngOnDestroy(): void {
		this._cell.unregister();
		this._labelable?.send({ type: 'control-id-unregistered', source: this._source });
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pressedWith(brnPressInput(event));
	}

	protected onMouseDown(event: MouseEvent): void {
		if (event.button !== 0) return;
		this._select.send({ type: 'trigger-pressed' });
		const input = this._cell.lastInput();
		this._press(input, 'activate', input === 'touch' ? 'consumed' : 'pending', event);
	}

	protected onClick(event: MouseEvent): void {
		if (event.detail === 0) {
			this._press('keyboard', 'activate', 'consumed', event);
			return;
		}
		if (this._select.send({ type: 'trigger-clicked' }).request === 'toggle') {
			this._press(brnPressInput(event), 'activate', 'consumed', event);
		}
	}

	protected onKeyDown(event: KeyboardEvent): void {
		const press = brnSelectKeyPress(event, { kind: 'trigger' });
		const result = this._select.send({ type: 'key-pressed', press, cause: event });
		brnSelectKeyHandled(result, event);
		if (result.request === 'open') this._press('keyboard', 'list-navigation', 'consumed', event);
	}

	protected onFocus(event: FocusEvent): void {
		this._select.send({ type: 'trigger-focused' });
		this._popover.send({ type: 'trigger-focus' }, event);
	}

	protected onBlur(event: FocusEvent): void {
		const popup = this._popover.parts.content();
		if (popup !== null && brnFocusStaysInside(popup, event)) return;
		this._select.send({ type: 'focus-left' });
	}

	private _labelTargetNamed(): void {
		const id = untracked(this._ownId);
		this._labelable?.send({ type: 'control-id-registered', source: this._source, id });
	}

	private _press(input: BrnPressInput, action: BrnPressAction, release: BrnGestureRelease, cause: Event): void {
		const trigger = this._cell.id();
		if (trigger === null || this._disabled()) return;
		this._popover.send({ type: 'trigger-press', trigger, input, action, release }, cause);
	}
}
