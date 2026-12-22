import {
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	inject,
	input,
	type OnDestroy,
	type OnInit,
} from '@angular/core';
import { BRN_CALENDAR_OWNER } from '@spartan-ng/brain/calendar-next';
import { BRN_FIELD, BRN_FIELD_ITEM, BRN_LABELABLE } from '@spartan-ng/brain/field-next';
import { BRN_FORM_CONTROL_GOVERNOR } from '@spartan-ng/brain/form-control-next';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { BrnDatePickerStore } from './brn-date-picker-store';

@Directive({
	selector: '[brnDatePickerCalendar]',
	exportAs: 'brnDatePickerCalendar',
	providers: [
		{ provide: BRN_CALENDAR_OWNER, useFactory: () => inject(BrnDatePickerStore).calendar },
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useFactory: () => inject(BrnDatePickerStore).calendar },
		{ provide: BRN_FIELD, useValue: null },
		{ provide: BRN_FIELD_ITEM, useValue: null },
		{ provide: BRN_LABELABLE, useValue: null },
	],
})
export class BrnDatePickerCalendar {}

@Directive({
	selector: '[brnDatePickerInputGroup]',
	exportAs: 'brnDatePickerInputGroup',
	host: {
		role: 'group',
		'[attr.data-popup-open]': '_store.popover.isOpen() ? "" : null',
		'[attr.data-disabled]': '_store.control.disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
	},
})
export class BrnDatePickerInputGroup implements OnDestroy {
	protected readonly _store = inject(BrnDatePickerStore);
	private readonly _unregister = this._store.registerAnchor(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);

	ngOnDestroy(): void {
		this._unregister();
	}
}

@Directive({
	selector: 'button[brnDatePickerClear]',
	exportAs: 'brnDatePickerClear',
	host: {
		type: 'button',
		'[attr.hidden]': '_store.text() === "" ? "" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'(click)': 'onClick($event)',
	},
})
export class BrnDatePickerClear implements OnInit, OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _store = inject(BrnDatePickerStore);
	private readonly _popover = inject(BrnPopover);
	protected readonly _disabled = computed(() => this.disabled() || this._store.locked());
	private readonly _cell = new BrnPopoverTriggerCell({
		element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'ignored',
	});

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), toBrnTriggerId(`${this._store.control.controlId()}-clear`));
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onClick(event: MouseEvent): void {
		if (this._disabled()) return;
		this._store.send({ type: 'clear-pressed', cause: event });
	}
}
