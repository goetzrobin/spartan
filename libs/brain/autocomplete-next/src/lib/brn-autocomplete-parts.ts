import {
	type AfterViewChecked,
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	numberAttribute,
	type OnDestroy,
	type OnInit,
} from '@angular/core';
import { BrnComboboxAnchorRegistry, brnComboboxInputAreaTarget } from '@spartan-ng/brain/combobox-next';
import {
	BRN_HOST_ATTRIBUTE_OWNER,
	brnDefaultButtonType,
	type BrnHostAttributes,
	brnKeepAttributes,
	type BrnOrientation,
} from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnAutocompleteStore } from './brn-autocomplete-store';

const NO_TAB_STOP = -1;

@Directive({
	selector: '[brnAutocompleteEmpty]',
	exportAs: 'brnAutocompleteEmpty',
	host: {
		role: 'status',
		'aria-live': 'polite',
		'aria-atomic': 'true',
		'[attr.hidden]': '_store.empty() ? null : ""',
	},
})
export class BrnAutocompleteEmpty {
	protected readonly _store = inject(BrnAutocompleteStore);
}

@Directive({
	selector: 'button[brnAutocompleteClear]',
	exportAs: 'brnAutocompleteClear',
	providers: [{ provide: BRN_HOST_ATTRIBUTE_OWNER, useExisting: forwardRef(() => BrnAutocompleteClear), multi: true }],
	host: {
		'[attr.tabindex]': 'tabindex()',
		'[attr.hidden]': '_store.inputValue() === "" ? "" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
		'(click)': 'onClick($event)',
	},
})
export class BrnAutocompleteClear implements OnInit, AfterViewChecked, OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly tabindex = input<number, unknown>(NO_TAB_STOP, {
		transform: (value) => numberAttribute(value, NO_TAB_STOP),
	});

	protected readonly _store = inject(BrnAutocompleteStore);
	protected readonly _popover = inject(BrnPopover);
	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	public readonly hostAttributes: BrnHostAttributes = {
		role: null,
		tabIndex: this.tabindex,
		disabled: this._disabled,
	};
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this._element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'ignored',
	});

	constructor() {
		brnDefaultButtonType();
	}

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), toBrnTriggerId(`${this._store.control.controlId()}-clear`));
	}

	ngAfterViewChecked(): void {
		const disabled = this._disabled() ? '' : null;
		brnKeepAttributes(this._element, { disabled, 'data-disabled': disabled, tabindex: `${this.tabindex()}` });
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onMouseDown(event: MouseEvent): void {
		event.preventDefault();
	}

	protected onClick(event: MouseEvent): void {
		if (this._disabled()) return;
		this._store.send({ type: 'clear-pressed', cause: event });
	}
}

@Component({
	selector: 'brn-autocomplete-value',
	exportAs: 'brnAutocompleteValue',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: '<ng-content>{{ value() }}</ng-content>',
})
export class BrnAutocompleteValue {
	private readonly _store = inject(BrnAutocompleteStore);
	public readonly value = this._store.inputValue;
}

@Directive({
	selector: '[brnAutocompleteSeparator]',
	exportAs: 'brnAutocompleteSeparator',
	host: {
		role: 'presentation',
		'[attr.data-orientation]': 'orientation()',
	},
})
export class BrnAutocompleteSeparator {
	public readonly orientation = input<BrnOrientation, BrnOrientation | null | undefined>('horizontal', {
		transform: (value) => value ?? 'horizontal',
	});
}

@Directive({
	selector: '[brnAutocompleteInputGroup]',
	exportAs: 'brnAutocompleteInputGroup',
	host: {
		role: 'group',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-list-empty]': '_store.empty() ? "" : null',
		'[attr.data-disabled]': '_store.control.disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
		'[attr.data-touched]': '_store.control.touched() ? "" : null',
		'[attr.data-dirty]': '_store.control.dirty() ? "" : null',
		'[attr.data-filled]': '_store.inputValue() === "" ? null : ""',
		'[attr.data-focused]': '_store.control.focused() ? "" : null',
		'[attr.data-invalid]': '_store.control.invalid() ? "" : null',
		'[attr.data-valid]': '_store.control.valid() === true ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
	},
})
export class BrnAutocompleteInputGroup {
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _store = inject(BrnAutocompleteStore);
	protected readonly _popover = inject(BrnPopover);

	constructor() {
		const destroyRef = inject(DestroyRef);
		destroyRef.onDestroy(this._popover.parts.registerInside(this.element, 'press-and-focus'));
		destroyRef.onDestroy(inject(BrnComboboxAnchorRegistry).register(this.element, 'input-group'));
	}

	protected onMouseDown(event: MouseEvent): void {
		if (!brnComboboxInputAreaTarget(event, this.element, null)) return;
		const result = this._store.send({ type: 'input-area-pressed' });
		if (result.preventDefault) event.preventDefault();
		if (result.request.kind !== 'open') return;
		this._popover.send({ type: 'owner-open', reason: result.request.reason, trigger: null }, event);
	}
}
