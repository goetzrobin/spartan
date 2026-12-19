import { Directive, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { brnOptionalBoolean, brnProgram } from '@spartan-ng/brain/core';
import { BrnMenuGroup } from './brn-menu-group';
import {
	BRN_MENU_ITEM_KIND,
	BRN_MENU_PLAIN_ITEM,
	type BrnMenuChangeReason,
	BrnMenuItem,
	type BrnMenuItemKind,
} from './brn-menu-item';
import {
	type BrnMenuCheckEvent,
	type BrnMenuCheckState,
	brnInitialMenuCheckState,
	brnMenuCheckValue,
	nextBrnMenuCheckState,
} from './model/brn-menu-check-model';

const ITEM_INPUTS = ['disabled', 'closeOnClick', 'label', 'aria-describedby', 'aria-keyshortcuts'];

const CHECKBOX_ITEM: BrnMenuItemKind = { ...BRN_MENU_PLAIN_ITEM, role: 'menuitemcheckbox', closesByDefault: false };

function brnMenuRadioItemKind(): BrnMenuItemKind {
	const group = inject(BrnMenuRadioGroup);
	return {
		...BRN_MENU_PLAIN_ITEM,
		role: 'menuitemradio',
		closesByDefault: false,
		groupDisabled: () => group.disabled(),
	};
}

function brnMenuChoice<Value>() {
	return brnProgram<BrnMenuCheckState<Value>, BrnMenuCheckEvent<Value>, never, null>({
		initial: brnInitialMenuCheckState(),
		update: nextBrnMenuCheckState,
		run: () => undefined,
	});
}

export interface BrnMenuCheckboxItemChangeDetails {
	readonly checked: boolean;
	readonly reason: BrnMenuChangeReason;
	readonly event: Event;
	cancel(): void;
}

export interface BrnMenuRadioGroupChangeDetails<Value> {
	readonly value: Value;
	readonly reason: BrnMenuChangeReason;
	readonly event: Event;
	cancel(): void;
}

@Directive({
	selector: '[brnMenuCheckboxItem]',
	exportAs: 'brnMenuCheckboxItem',
	providers: [{ provide: BRN_MENU_ITEM_KIND, useValue: CHECKBOX_ITEM }],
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
		transform: brnOptionalBoolean,
	});
	public readonly defaultChecked = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly checkedChangeDetails = output<BrnMenuCheckboxItemChangeDetails>();
	public readonly checkedChange = output<boolean>();

	private readonly _item = inject(BrnMenuItem);
	private readonly _own = brnMenuChoice<boolean>();
	public readonly checked = computed(() => {
		const controlled = this.checkedInput();
		return brnMenuCheckValue(
			this._own.state(),
			controlled === undefined ? { kind: 'unset' } : { kind: 'set', value: controlled },
			this.defaultChecked(),
		);
	});
	public readonly highlighted = this._item.highlighted;
	public readonly disabled = this._item.isDisabled;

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
		this._own.send({ type: 'chosen', value: checked });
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
	public readonly valueChangeDetails = output<BrnMenuRadioGroupChangeDetails<Value>>();
	public readonly valueChange = output<Value>();

	private readonly _own = brnMenuChoice<Value>();
	public readonly value = computed(() => {
		const controlled = this.valueInput();
		return brnMenuCheckValue<Value | undefined>(
			this._own.state(),
			controlled === undefined ? { kind: 'unset' } : { kind: 'set', value: controlled },
			this.defaultValue(),
		);
	});

	public select(value: Value): void {
		if (this.disabled() || Object.is(this.value(), value)) return;
		this._own.send({ type: 'chosen', value });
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
	providers: [{ provide: BRN_MENU_ITEM_KIND, useFactory: brnMenuRadioItemKind }],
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
