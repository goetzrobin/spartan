import {
	booleanAttribute,
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnDestroy,
	type OnInit,
} from '@angular/core';
import { BrnComboboxAnchorRegistry, brnComboboxInputAreaTarget } from '@spartan-ng/brain/combobox-next';
import { brnDefaultButtonType, type BrnOrientation } from '@spartan-ng/brain/core';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnAutocompleteStore } from './brn-autocomplete-store';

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
	host: {
		tabindex: '-1',
		'[attr.hidden]': '_store.inputValue() === "" ? "" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
		'(click)': 'onClick($event)',
	},
})
export class BrnAutocompleteClear implements OnInit, OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _store = inject(BrnAutocompleteStore);
	protected readonly _popover = inject(BrnPopover);
	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	private readonly _cell = new BrnPopoverTriggerCell({
		element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'ignored',
		ownerRenamed: () => undefined,
	});

	constructor() {
		brnDefaultButtonType();
	}

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), toBrnTriggerId(`${this._store.control.controlId()}-clear`));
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
		destroyRef.onDestroy(this._popover.parts.registerInside(this.element));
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
