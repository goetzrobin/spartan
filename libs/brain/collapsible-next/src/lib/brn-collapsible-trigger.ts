import { type AfterViewChecked, booleanAttribute, computed, Directive, ElementRef, inject, input } from '@angular/core';
import type { BrnNativeButtonType } from '@spartan-ng/brain/core';
import { brnKeepAttributes, brnOwnEvent } from '@spartan-ng/brain/core';
import { brnCollapsibleParent } from './brn-collapsible-token';

@Directive({
	selector: 'button[brnCollapsibleTrigger]',
	exportAs: 'brnCollapsibleTrigger',
	host: {
		'[attr.data-panel-open]': '_collapsible.isOpen() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-starting-style]': '_collapsible.startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_collapsible.endingStyle() ? "" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.aria-expanded]': '_collapsible.isOpen()',
		'[attr.aria-controls]': '_collapsible.controls()',
		'[type]': 'type()',
		'(click)': '_pressed($event)',
	},
})
export class BrnCollapsibleTrigger implements AfterViewChecked {
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _collapsible = brnCollapsibleParent('trigger');

	public readonly type = input<BrnNativeButtonType>('button');
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _disabled = computed(() => this.disabled() || this._collapsible.disabled());

	ngAfterViewChecked(): void {
		const disabled = this._disabled() ? '' : null;
		brnKeepAttributes(this._element, { disabled, 'data-disabled': disabled });
	}

	protected _pressed(event: Event): void {
		this._collapsible.send({ type: 'trigger-pressed', source: event, triggerDisabled: this.disabled() });
	}

	public toggle(): void {
		this._collapsible.send({ type: 'trigger-toggle', source: brnOwnEvent(), triggerDisabled: this.disabled() });
	}
}
