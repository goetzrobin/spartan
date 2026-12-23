import { DestroyRef, Directive, ElementRef, contentChild, inject } from '@angular/core';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { BrnComboboxAnchorRegistry } from './brn-combobox-anchor-registry';
import { BrnComboboxChips } from './brn-combobox-chips';
import { brnComboboxInputAreaTarget, brnComboboxSendInputAreaPress } from './brn-combobox-input-press';
import { brnComboboxHearAnswer } from './brn-combobox-open-answer';
import { BrnComboboxStore } from './brn-combobox-store';

@Directive({
	selector: '[brnComboboxInputGroup]',
	exportAs: 'brnComboboxInputGroup',
	host: {
		role: 'group',
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-popup-side]': '_store.popupSide()',
		'[attr.data-list-empty]': '_store.empty() ? "" : null',
		'[attr.data-disabled]': '_store.control.disabled() ? "" : null',
		'[attr.data-readonly]': '_store.control.readonly() ? "" : null',
		'[attr.data-placeholder]': '_store.filled() ? null : ""',
		'[attr.data-touched]': '_store.control.touched() ? "" : null',
		'[attr.data-dirty]': '_store.control.dirty() ? "" : null',
		'[attr.data-valid]': '_store.control.valid() === true ? "" : null',
		'[attr.data-invalid]': '_store.control.invalid() ? "" : null',
		'[attr.data-filled]': '_store.filled() ? "" : null',
		'[attr.data-focused]': '_store.control.focused() ? "" : null',
		'(mousedown)': 'onMouseDown($event)',
	},
})
export class BrnComboboxInputGroup {
	public readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _store = inject(BrnComboboxStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _chips = contentChild(BrnComboboxChips, { descendants: true });

	constructor() {
		const destroyRef = inject(DestroyRef);
		destroyRef.onDestroy(this._popover.parts.registerInside(this.element, 'press-and-focus'));
		destroyRef.onDestroy(inject(BrnComboboxAnchorRegistry).register(this.element, 'input-group'));
	}

	protected onMouseDown(event: MouseEvent): void {
		if (!brnComboboxInputAreaTarget(event, this.element, this._chips()?.element ?? null)) return;
		const request = brnComboboxSendInputAreaPress(this._store, event).request;
		if (request.kind !== 'open') return;
		const answer = this._popover.send({ type: 'owner-open', reason: request.reason, trigger: null }, event);
		brnComboboxHearAnswer(this._store, answer);
	}
}
