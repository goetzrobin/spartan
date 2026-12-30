import { Directive, type OnDestroy, type OnInit, computed, inject } from '@angular/core';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { injectBrnSelectStore } from './brn-select-parent';

const NOT_A_LABEL_TARGET = 'button,input,select,textarea';

interface BrnSelectLabelFocus extends FocusOptions {
	readonly focusVisible: boolean;
}

const VISIBLE_FOCUS: BrnSelectLabelFocus = { focusVisible: true };

@Directive({
	selector: '[brnSelectLabel]',
	exportAs: 'brnSelectLabel',
	host: {
		'[id]': 'id()',
		'(click)': 'onClick($event)',
		'(pointerdown)': 'onPointerDown($event)',
	},
})
export class BrnSelectLabel implements OnInit, OnDestroy {
	private readonly _select = injectBrnSelectStore('brnSelectLabel');
	private readonly _popover = inject(BrnPopover);

	public readonly id = this._select.labelId;

	protected readonly _trigger = computed(() => this._popover.parts.triggerElements()[0] ?? null);

	ngOnInit(): void {
		this._select.send({ type: 'label-added' });
	}

	ngOnDestroy(): void {
		this._select.send({ type: 'label-removed' });
	}

	protected onPointerDown(event: PointerEvent): void {
		event.preventDefault();
	}

	protected onClick(event: MouseEvent): void {
		const target = event.target;
		if (target instanceof Element && target.closest(NOT_A_LABEL_TARGET) !== null) return;
		if (!event.defaultPrevented && event.detail > 1) event.preventDefault();
		this._trigger()?.focus(VISIBLE_FOCUS);
	}
}
