import { Directive, booleanAttribute, computed, inject, input, output, signal } from '@angular/core';
import { BrnMenuGroup } from './brn-menu-group';
import { BrnMenuItem } from './brn-menu-item';

const ITEM_INPUTS = ['disabled', 'closeOnClick', 'label', 'aria-describedby', 'aria-keyshortcuts'];

export type BrnMenuChangeReason = 'item-press';

export interface BrnMenuCheckedChangeDetails {
	readonly checked: boolean;
	readonly reason: BrnMenuChangeReason;
	readonly event: Event;
	cancel(): void;
}

export interface BrnMenuRadioValueChangeDetails<Value> {
	readonly value: Value;
	readonly reason: BrnMenuChangeReason;
	readonly event: Event;
	cancel(): void;
}

@Directive({
	selector: '[brnMenuCheckboxItem]',
	exportAs: 'brnMenuCheckboxItem',
	hostDirectives: [{ directive: BrnMenuItem, inputs: ITEM_INPUTS }],
	host: {
		'[attr.aria-checked]': 'checked()',
		'[attr.data-checked]': 'checked() ? "" : null',
		'[attr.data-unchecked]': 'checked() ? null : ""',
		'(click)': 'onClick($event)',
	},
})
export class BrnMenuCheckboxItem {
	public readonly checkedInput = input<boolean | undefined, unknown>(undefined, {
		alias: 'checked',
		transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
	});
	public readonly defaultChecked = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly checkedChangeDetails = output<BrnMenuCheckedChangeDetails>();
	public readonly checkedChange = output<boolean>();

	private readonly _item = inject(BrnMenuItem);
	private readonly _own = signal<boolean | null>(null);
	public readonly checked = computed(() => this.checkedInput() ?? this._own() ?? this.defaultChecked());
	public readonly highlighted = this._item.highlighted;
	public readonly disabled = this._item.isDisabled;

	constructor() {
		this._item.role.set('menuitemcheckbox');
		this._item.closesByDefault = false;
	}

	protected onClick(event: MouseEvent): void {
		if (this._item.isDisabled()) return;
		const checked = !this.checked();
		const decision = new AbortController();
		this.checkedChangeDetails.emit({
			checked,
			reason: 'item-press',
			event,
			cancel: () => {
				decision.abort();
			},
		});
		if (decision.signal.aborted) return;
		this._own.set(checked);
		this.checkedChange.emit(checked);
	}
}

@Directive({
	selector: '[brnMenuCheckboxItemIndicator]',
	exportAs: 'brnMenuCheckboxItemIndicator',
	host: {
		'aria-hidden': 'true',
		'[attr.hidden]': '_item.checked() ? null : ""',
		'[attr.data-checked]': '_item.checked() ? "" : null',
		'[attr.data-unchecked]': '_item.checked() ? null : ""',
		'[attr.data-disabled]': '_item.disabled() ? "" : null',
		'[attr.data-highlighted]': '_item.highlighted() ? "" : null',
	},
})
export class BrnMenuCheckboxItemIndicator {
	protected readonly _item = inject(BrnMenuCheckboxItem);
}

@Directive({
	selector: '[brnMenuRadioGroup]',
	exportAs: 'brnMenuRadioGroup',
	hostDirectives: [BrnMenuGroup],
	host: {
		'[attr.aria-disabled]': 'disabled() ? "true" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
	},
})
export class BrnMenuRadioGroup<Value = unknown> {
	public readonly valueInput = input<Value | undefined>(undefined, { alias: 'value' });
	public readonly defaultValue = input<Value | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly valueChangeDetails = output<BrnMenuRadioValueChangeDetails<Value>>();
	public readonly valueChange = output<Value>();

	private readonly _own = signal<{ readonly value: Value } | null>(null);
	public readonly value = computed(() => {
		const controlled = this.valueInput();
		if (controlled !== undefined) return controlled;
		const own = this._own();
		return own === null ? this.defaultValue() : own.value;
	});

	public select(value: Value): void {
		if (this.disabled() || Object.is(this.value(), value)) return;
		this._own.set({ value });
		this.valueChange.emit(value);
	}

	public selectFrom(value: Value, event: Event): void {
		if (this.disabled() || Object.is(this.value(), value)) return;
		const decision = new AbortController();
		this.valueChangeDetails.emit({
			value,
			reason: 'item-press',
			event,
			cancel: () => {
				decision.abort();
			},
		});
		if (decision.signal.aborted) return;
		this.select(value);
	}
}

@Directive({
	selector: '[brnMenuRadioItem]',
	exportAs: 'brnMenuRadioItem',
	hostDirectives: [{ directive: BrnMenuItem, inputs: ITEM_INPUTS }],
	host: {
		'[attr.aria-checked]': 'checked()',
		'[attr.data-checked]': 'checked() ? "" : null',
		'[attr.data-unchecked]': 'checked() ? null : ""',
		'(click)': 'onClick($event)',
	},
})
export class BrnMenuRadioItem<Value = unknown> {
	public readonly value = input.required<Value>();

	private readonly _item = inject(BrnMenuItem);
	private readonly _group = inject<BrnMenuRadioGroup<Value>>(BrnMenuRadioGroup);
	public readonly checked = computed(() => Object.is(this._group.value(), this.value()));
	public readonly highlighted = this._item.highlighted;
	public readonly disabled = this._item.isDisabled;

	constructor() {
		this._item.role.set('menuitemradio');
		this._item.closesByDefault = false;
		this._item.groupDisabled.set(() => this._group.disabled());
	}

	protected onClick(event: MouseEvent): void {
		if (!this._item.isDisabled()) this._group.selectFrom(this.value(), event);
	}
}

@Directive({
	selector: '[brnMenuRadioItemIndicator]',
	exportAs: 'brnMenuRadioItemIndicator',
	host: {
		'aria-hidden': 'true',
		'[attr.hidden]': '_item.checked() ? null : ""',
		'[attr.data-checked]': '_item.checked() ? "" : null',
		'[attr.data-unchecked]': '_item.checked() ? null : ""',
		'[attr.data-disabled]': '_item.disabled() ? "" : null',
		'[attr.data-highlighted]': '_item.highlighted() ? "" : null',
	},
})
export class BrnMenuRadioItemIndicator {
	protected readonly _item = inject(BrnMenuRadioItem);
}
