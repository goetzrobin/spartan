import {
	DestroyRef,
	Directive,
	ElementRef,
	type OnDestroy,
	type OnInit,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { type BrnUnset, brnOptional, brnOptionalBoolean } from '@spartan-ng/brain/core';
import { brnLabelledBy } from '@spartan-ng/brain/form-control-next';
import {
	BrnPopover,
	BrnPopoverTriggerCell,
	type BrnTriggerPress,
	brnPressInput,
	toBrnTriggerId,
} from '@spartan-ng/brain/popover-next';
import { brnComboboxKeyHandled } from './brn-combobox-keys';
import { brnComboboxHearAnswer } from './brn-combobox-open-answer';
import { BrnComboboxPartsRegistry } from './brn-combobox-parts-registry';
import { BrnComboboxStore } from './brn-combobox-store';

@Directive({
	selector: 'button[brnComboboxTrigger]',
	exportAs: 'brnComboboxTrigger',
	host: {
		type: 'button',
		'[attr.tabindex]': '_store.inputInsidePopup() ? 0 : -1',
		'[attr.role]': '_store.inputInsidePopup() ? "combobox" : null',
		'[attr.aria-haspopup]': '_store.inputInsidePopup() ? "dialog" : "listbox"',
		'[id]': 'triggerId()',
		'[attr.aria-expanded]': '_popover.isOpen()',
		'[attr.aria-controls]': '_store.inputInsidePopup() && _popover.isOpen() ? _popover.contentId() : null',
		'[attr.aria-label]': 'ariaLabel() ?? null',
		'[attr.aria-labelledby]': '_labelledBy()',
		'[attr.aria-invalid]': '_invalid() ? "true" : null',
		'[attr.aria-required]': '_store.inputInsidePopup() && _store.control.required() ? "true" : null',
		'[attr.aria-readonly]': '_store.inputInsidePopup() && _store.control.readonly() ? "true" : null',
		'[attr.data-popup-side]': '_store.popupSide()',
		'[attr.data-list-empty]': '_store.empty() ? "" : null',
		'[attr.data-placeholder]': '_store.filled() ? null : ""',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
		'[attr.data-touched]': '_store.control.touched() ? "" : null',
		'[attr.data-dirty]': '_store.control.dirty() ? "" : null',
		'[attr.data-valid]': '_store.control.valid() === true ? "" : null',
		'[attr.data-invalid]': '_store.control.invalid() ? "" : null',
		'[attr.data-matches-spartan-invalid]': '_store.inputInsidePopup() && _store.control.invalid() ? "true" : null',
		'[attr.data-filled]': '_store.filled() ? "" : null',
		'[attr.data-focused]': '_store.control.focused() ? "" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'(pointerdown)': 'onPointerDown($event)',
		'(mousedown)': 'onMouseDown($event)',
		'(focus)': 'onFocus()',
		'(click)': 'onClick($event)',
		'(keydown)': 'onKeyDown($event)',
	},
})
export class BrnComboboxTrigger implements OnInit, OnDestroy {
	public readonly id = input<string | undefined>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly ariaLabel = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-label',
		transform: brnOptional,
	});
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaInvalid = input<boolean | undefined, unknown>(undefined, {
		alias: 'aria-invalid',
		transform: (value) => (value === '' ? undefined : brnOptionalBoolean(value)),
	});

	protected readonly _store = inject(BrnComboboxStore);
	protected readonly _popover = inject(BrnPopover);
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _cell = new BrnPopoverTriggerCell({
		element: this.element,
		disabled: () => this._disabled(),
		payload: () => undefined,
		closeDelay: () => 0,
		press: (): BrnTriggerPress => 'toggles',
	});

	protected readonly _disabled = computed(() => this.disabled() || this._store.control.disabled());
	protected readonly _invalid = computed(
		() => this.ariaInvalid() ?? (this._store.control.invalid() && !this._disabled()),
	);
	protected readonly _labelledBy = computed(() =>
		brnLabelledBy(this.ariaLabel() ?? null, this.ariaLabelledby() ?? null, this._store.control.labelId()),
	);
	public readonly standsForInput = this._store.inputInsidePopup;
	private readonly _ownId = computed(() => {
		const controlId = this._store.control.controlId();
		return this.id() ?? (this._store.inputInsidePopup() ? controlId : `${controlId}-trigger`);
	});
	public readonly triggerId = computed(() => this._cell.id() ?? this._ownId());

	constructor() {
		inject(DestroyRef).onDestroy(inject(BrnComboboxPartsRegistry).triggers.register(this));
	}

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), toBrnTriggerId(this._ownId()));
	}

	public renamed(): void {
		this._cell.rename(toBrnTriggerId(this._ownId()));
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected onPointerDown(event: PointerEvent): void {
		this._cell.pressedWith(brnPressInput(event));
	}

	protected onMouseDown(event: MouseEvent): void {
		event.preventDefault();
		this._store.send({ type: 'trigger-approached', by: 'mousedown' });
	}

	protected onFocus(): void {
		this._store.send({ type: 'trigger-approached', by: 'focus' });
	}

	protected onKeyDown(event: KeyboardEvent): void {
		const result = this._store.sendPlain({
			type: 'trigger-key-pressed',
			key: event.key,
			triggerDisabled: this.disabled(),
			cause: event,
		});
		brnComboboxKeyHandled(result, event);
		if (event.key === 'Tab') this._tab(event);
		const request = result.request;
		if (request.kind !== 'open') return;
		const answer = this._popover.send(
			{
				type: 'owner-open',
				reason: request.reason,
				trigger: this._store.inputInsidePopup() ? this._cell.id() : null,
			},
			event,
		);
		brnComboboxHearAnswer(this._store, answer);
	}

	private _tab(event: KeyboardEvent): void {
		if (event.shiftKey || !this._store.inputInsidePopup() || !this._popover.isOpen()) return;
		event.preventDefault();
		this._popover.send({ type: 'focus-guard', guard: 'after-trigger' }, event);
	}

	protected onClick(event: MouseEvent): void {
		const trigger = this._cell.id();
		if (trigger === null || this._disabled()) return;
		const input = event.detail === 0 ? 'keyboard' : this._cell.lastInput();
		this._popover.send({ type: 'trigger-press', trigger, input, action: 'activate', release: 'consumed' }, event);
		this._store.send({ type: 'trigger-pressed', cause: event });
	}
}
