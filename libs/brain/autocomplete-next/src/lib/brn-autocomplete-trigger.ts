import {
	Directive,
	ElementRef,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	brnPressInput,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnAutocompleteStore } from './brn-autocomplete-store';

@Directive({
	selector: 'button[brnAutocompleteTrigger]',
	exportAs: 'brnAutocompleteTrigger',
	host: {
		type: 'button',
		'[attr.tabindex]': '_store.inputInsidePopup() ? 0 : -1',
		'[attr.role]': '_store.inputInsidePopup() ? "combobox" : null',
		'[attr.aria-haspopup]': '_store.inputInsidePopup() ? "dialog" : "listbox"',
		'[id]': 'triggerId()',
		'[attr.aria-expanded]': '_popover.isOpen()',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-list-empty]': '_store.empty() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'(pointerdown)': 'onPointerDown($event)',
		'(mousedown)': 'onMouseDown($event)',
		'(click)': 'onClick($event)',
	},
})
export class BrnAutocompleteTrigger implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _store = inject(BrnAutocompleteStore);
	protected readonly _popover = inject(BrnPopover);
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this.element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
		ownerRenamed: () => undefined,
	});

	protected readonly _disabled = computed(
		() => this.disabled() || this._store.control.disabled() || this._store.control.readonly(),
	);
	public readonly triggerId = computed(() => {
		const controlId = this._store.control.controlId();
		return this.id() ?? (this._store.inputInsidePopup() ? controlId : `${controlId}-trigger`);
	});

	ngOnInit(): void {
		const key = this.id() ?? `${this._store.control.controlId()}-trigger`;
		this._cell.register(this._popover.owner(), toBrnTriggerId(key));
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pressedWith(brnPressInput(event));
	}

	protected onMouseDown(event: MouseEvent): void {
		event.preventDefault();
	}

	protected onClick(event: MouseEvent): void {
		const trigger = this._cell.id();
		if (trigger === null || this._disabled()) return;
		const input = event.detail === 0 ? 'keyboard' : this._cell.lastInput();
		this._popover.send({ type: 'trigger-press', trigger, input, action: 'activate', release: 'consumed' }, event);
		this._store.send({ type: 'trigger-pressed' });
	}
}
