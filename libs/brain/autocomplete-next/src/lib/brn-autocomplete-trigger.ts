import {
	type AfterViewChecked,
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	type OnDestroy,
	type OnInit,
} from '@angular/core';
import {
	BRN_HOST_ATTRIBUTE_OWNER,
	brnDefaultButtonType,
	type BrnHostAttributes,
	brnKeepAttributes,
	brnOptional,
	brnOptionalBoolean,
	type BrnUnset,
} from '@spartan-ng/brain/core';
import { brnMergeDescribedBy } from '@spartan-ng/brain/form-control-next';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	brnPressInput,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnAutocompleteStore } from './brn-autocomplete-store';

@Directive({
	selector: 'button[brnAutocompleteTrigger]',
	exportAs: 'brnAutocompleteTrigger',
	providers: [
		{ provide: BRN_HOST_ATTRIBUTE_OWNER, useExisting: forwardRef(() => BrnAutocompleteTrigger), multi: true },
	],
	host: {
		'[attr.tabindex]': '_tabindex()',
		'[attr.role]': '_role()',
		'[attr.aria-haspopup]': '_store.inputInsidePopup() ? "dialog" : "listbox"',
		'[id]': 'triggerId()',
		'[attr.aria-expanded]': '_popover.isOpen()',
		'[attr.aria-invalid]': '_invalid() ? "true" : null',
		'[attr.aria-describedby]': '_describedBy()',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-list-empty]': '_store.empty() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
		'[attr.data-invalid]': '_store.control.invalid() ? "" : null',
		'[attr.data-matches-spartan-invalid]': '_marked() ? "true" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'(pointerdown)': 'onPointerDown($event)',
		'(mousedown)': 'onMouseDown($event)',
		'(click)': 'onClick($event)',
	},
})
export class BrnAutocompleteTrigger implements OnInit, AfterViewChecked, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly ariaDescribedby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-describedby',
		transform: brnOptional,
	});
	public readonly ariaInvalid = input<boolean | undefined, unknown>(undefined, {
		alias: 'aria-invalid',
		transform: (value) => (value === '' ? undefined : brnOptionalBoolean(value)),
	});

	protected readonly _store = inject(BrnAutocompleteStore);
	protected readonly _popover = inject(BrnPopover);
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this.element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
	});

	private readonly _off = computed(() => this.disabled() || this._store.control.disabled());
	protected readonly _disabled = computed(() => this._off() || this._store.control.readonly());
	protected readonly _describedBy = computed(() =>
		brnMergeDescribedBy(this.ariaDescribedby() ?? null, this._store.control.fieldDescribedBy()),
	);
	protected readonly _role = computed(() => (this._store.inputInsidePopup() ? 'combobox' : null));
	protected readonly _tabindex = computed(() => (this._store.inputInsidePopup() ? 0 : -1));
	public readonly hostAttributes: BrnHostAttributes = {
		role: this._role,
		tabIndex: this._tabindex,
		disabled: this._disabled,
	};
	protected readonly _invalid = computed(() => this.ariaInvalid() ?? (this._store.control.invalid() && !this._off()));
	protected readonly _marked = computed(
		() => (this._store.inputInsidePopup() && this._store.control.invalid()) || this.ariaInvalid() === true,
	);
	public readonly triggerId = computed(() => {
		const controlId = this._store.control.controlId();
		return this.id() ?? (this._store.inputInsidePopup() ? controlId : `${controlId}-trigger`);
	});

	constructor() {
		brnDefaultButtonType();
	}

	ngOnInit(): void {
		const key = this.id() ?? `${this._store.control.controlId()}-trigger`;
		this._cell.register(this._popover.owner(), toBrnTriggerId(key));
	}

	ngAfterViewChecked(): void {
		const disabled = this._disabled() ? '' : null;
		brnKeepAttributes(this.element, {
			disabled,
			'data-disabled': disabled,
			tabindex: `${this._tabindex()}`,
		});
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pressedWith(brnPressInput(event));
	}

	protected onMouseDown(event: MouseEvent): void {
		if (this._cell.lastInput() !== 'touch' || this._store.inputInsidePopup()) event.preventDefault();
	}

	protected onClick(event: MouseEvent): void {
		const trigger = this._cell.id();
		if (trigger === null || this._disabled()) return;
		const input = event.detail === 0 ? 'keyboard' : this._cell.lastInput();
		this._popover.send({ type: 'trigger-press', trigger, input, action: 'activate', release: 'consumed' }, event);
		this._store.send({ type: 'trigger-pressed', input });
	}
}
