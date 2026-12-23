import {
	type AfterViewChecked,
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	inject,
	input,
	type OnDestroy,
	type OnInit,
} from '@angular/core';
import { BRN_CALENDAR_OWNER, type BrnCalendarOwner, type BrnCalendarValue } from '@spartan-ng/brain/calendar-next';
import { brnComposedContains, brnDefaultButtonType, type BrnUnset } from '@spartan-ng/brain/core';
import { BRN_FIELD, BRN_FIELD_ITEM, BRN_LABELABLE } from '@spartan-ng/brain/field-next';
import {
	BRN_FORM_CONTROL_GOVERNOR,
	type BrnFormControlChangeReason,
	type BrnFormControlGovernor,
	type BrnFormControlSettle,
	brnFormControlTaken,
} from '@spartan-ng/brain/form-control-next';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { brnKeepDatePickerAttributes } from './brn-date-picker-attributes';
import { BrnDatePickerStore } from './brn-date-picker-store';
import type { BrnDatePickerRequest } from './model/brn-date-picker-text-model';

@Directive({
	selector: '[brnDatePickerCalendar]',
	exportAs: 'brnDatePickerCalendar',
	providers: [
		{ provide: BRN_CALENDAR_OWNER, useExisting: BrnDatePickerCalendar },
		{ provide: BRN_FORM_CONTROL_GOVERNOR, useExisting: BrnDatePickerCalendar },
		{ provide: BRN_FIELD, useValue: null },
		{ provide: BRN_FIELD_ITEM, useValue: null },
		{ provide: BRN_LABELABLE, useValue: null },
	],
})
export class BrnDatePickerCalendar<D> implements BrnCalendarOwner<D>, BrnFormControlGovernor<BrnCalendarValue<D>> {
	private readonly _store = inject<BrnDatePickerStore<D>>(BrnDatePickerStore);
	private readonly _popover = inject(BrnPopover);
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly mode = this._store.options.mode;
	public readonly minSelected = this._store.options.minSelected;
	public readonly maxSelected = this._store.options.maxSelected;
	public readonly excludeDisabled = this._store.options.excludeDisabled;
	public readonly min = this._store.options.min;
	public readonly max = this._store.options.max;
	public readonly startMonth = this._store.options.startMonth;
	public readonly endMonth = this._store.options.endMonth;
	public readonly dateDisabled = this._store.options.dateDisabled;
	public readonly dateHidden = this._store.options.dateHidden;
	public readonly disabled = this._store.control.disabled;
	public readonly readOnly = this._store.control.readonly;
	public readonly required = this._store.control.required;
	public readonly governance = computed(
		() => ({ kind: 'governed', value: this._store.control.value(), locked: this._store.locked() }) as const,
	);

	public timeZone(): string | undefined {
		return this._store.options.timeZone();
	}

	public watchTimeZone(changed: (previous: string | undefined) => void): () => void {
		return this._store.attach({ kind: 'calendar', item: { zoneChanged: changed } });
	}

	public takesFocus(): boolean {
		const popup = this._popover.parts.content();
		return this._popover.isOpen() || popup === null || !brnComposedContains(popup, this._element);
	}

	public selectionKept(cause: Event): void {
		this._closed(
			this._store.ask({ type: 'pick-kept', completes: this._store.values.completes(this._store.control.value()) }),
			cause,
		);
	}

	private _closed(request: BrnDatePickerRequest, cause: Event): void {
		if (request.kind === 'close-after-pick') this._popover.send({ type: 'item-press' }, cause);
	}

	public propose(
		value: BrnCalendarValue<D>,
		_reason: BrnFormControlChangeReason,
		cause: Event,
		settle: BrnFormControlSettle,
	): void {
		if (this._store.ask({ type: 'date-picked' }).kind !== 'propose-pick') {
			settle('refused');
			return;
		}
		const completes = this._store.values.completes(value);
		this._store.control.propose(value, 'item-press', cause, (outcome) => {
			settle(outcome);
			this._closed(this._store.ask({ type: 'pick-settled', taken: brnFormControlTaken(outcome), completes }), cause);
		});
	}

	public valueChanged(): undefined {
		return undefined;
	}

	public formWritten(): undefined {
		return undefined;
	}

	public disabledChanged(): undefined {
		return undefined;
	}
}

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
	private readonly _unregister = this._store.attach({
		kind: 'anchor',
		item: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
	});

	ngOnDestroy(): void {
		this._unregister();
	}
}

@Directive({
	selector: 'button[brnDatePickerClear]',
	exportAs: 'brnDatePickerClear',
	host: {
		'[attr.tabindex]': '_tabindex()',
		'[attr.hidden]': '_store.text() === "" ? "" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'(click)': 'onClick($event)',
	},
})
export class BrnDatePickerClear implements OnInit, AfterViewChecked, OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _store = inject(BrnDatePickerStore);
	private readonly _popover = inject(BrnPopover);
	protected readonly _disabled = computed(() => this.disabled() || this._store.locked());
	public readonly tabindex = input<string | undefined, BrnUnset<string | number>>(undefined, {
		transform: (value) => (value === null || value === undefined || value === '' ? undefined : String(value)),
	});
	protected readonly _tabindex = computed(
		() => this.tabindex() ?? (this._store.triggerRole() === 'beside-the-field' ? '-1' : null),
	);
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
		brnKeepDatePickerAttributes(this._element, { disabled: this._disabled(), tabindex: this._tabindex() });
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onClick(event: MouseEvent): void {
		if (this._disabled()) return;
		this._store.send({ type: 'clear-pressed', cause: event });
	}
}
