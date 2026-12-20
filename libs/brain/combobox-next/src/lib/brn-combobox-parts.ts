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
	BrnPopoverIds,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnComboboxStore } from './brn-combobox-store';

@Directive({
	selector: '[brnComboboxEmpty]',
	exportAs: 'brnComboboxEmpty',
	host: {
		role: 'status',
		'aria-live': 'polite',
		'aria-atomic': 'true',
		'[attr.hidden]': '_store.empty() ? null : ""',
	},
})
export class BrnComboboxEmpty {
	protected readonly _store = inject(BrnComboboxStore);
}

@Directive({
	selector: 'button[brnComboboxClear]',
	exportAs: 'brnComboboxClear',
	host: {
		type: 'button',
		tabindex: '-1',
		'[attr.hidden]': '_shown() ? null : ""',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
		'(click)': 'onClick($event)',
	},
})
export class BrnComboboxClear implements OnInit, OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _store = inject(BrnComboboxStore);
	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	protected readonly _shown = computed(() => this._store.filled() || this._store.inputValue() !== '');
	private readonly _popover = inject(BrnPopover);
	private readonly _cellId = inject(BrnPopoverIds).next('combobox-clear');
	private readonly _cell = new BrnPopoverTriggerCell({
		element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'ignored',
	});

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), toBrnTriggerId(this._cellId));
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
