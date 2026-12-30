import {
	type AfterViewChecked,
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	numberAttribute,
	type OnDestroy,
	type OnInit,
} from '@angular/core';
import {
	BRN_HOST_ATTRIBUTE_OWNER,
	brnDefaultButtonType,
	type BrnHostAttributes,
	brnKeepAttributes,
} from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverIds,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnComboboxStore } from './brn-combobox-store';

const NO_TAB_STOP = -1;

@Directive({
	selector: 'button[brnComboboxClear]',
	exportAs: 'brnComboboxClear',
	providers: [{ provide: BRN_HOST_ATTRIBUTE_OWNER, useExisting: forwardRef(() => BrnComboboxClear), multi: true }],
	host: {
		'[attr.tabindex]': 'tabindex()',
		'[attr.hidden]': '_shown() ? null : ""',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
		'(click)': 'onClick($event)',
	},
})
export class BrnComboboxClear implements OnInit, AfterViewChecked, OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly tabindex = input<number, unknown>(NO_TAB_STOP, {
		transform: (value) => numberAttribute(value, NO_TAB_STOP),
	});

	protected readonly _store = inject(BrnComboboxStore);
	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	public readonly hostAttributes: BrnHostAttributes = {
		role: null,
		tabIndex: this.tabindex,
		disabled: this._disabled,
	};
	protected readonly _shown = computed(() => this._store.filled() || this._store.inputValue() !== '');
	private readonly _popover = inject(BrnPopover);
	private readonly _cellId = inject(BrnPopoverIds).next('combobox-clear');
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
		this._cell.register(this._popover.owner(), toBrnTriggerId(this._cellId));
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
