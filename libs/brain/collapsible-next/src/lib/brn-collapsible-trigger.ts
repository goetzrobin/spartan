import {
	type AfterViewChecked,
	booleanAttribute,
	computed,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
} from '@angular/core';
import {
	BRN_HOST_ATTRIBUTE_OWNER,
	brnDefaultButtonType,
	type BrnHostAttributes,
	brnKeepAttributes,
	brnOwnEvent,
} from '@spartan-ng/brain/core';
import { brnCollapsibleParent } from './brn-collapsible-token';

@Directive({
	selector: 'button[brnCollapsibleTrigger]',
	exportAs: 'brnCollapsibleTrigger',
	providers: [{ provide: BRN_HOST_ATTRIBUTE_OWNER, useExisting: forwardRef(() => BrnCollapsibleTrigger), multi: true }],
	host: {
		'[attr.data-panel-open]': '_collapsible.isOpen() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-starting-style]': '_collapsible.startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_collapsible.endingStyle() ? "" : null',
		'[attr.disabled]': '_disabled() ? "" : null',
		'[attr.aria-expanded]': '_collapsible.isOpen()',
		'[attr.aria-controls]': '_collapsible.controls()',
		'(click)': '_pressed($event)',
	},
})
export class BrnCollapsibleTrigger implements AfterViewChecked {
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _collapsible = brnCollapsibleParent('trigger');

	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _disabled = computed(() => this.disabled() || this._collapsible.disabled());
	public readonly hostAttributes: BrnHostAttributes = {
		role: null,
		tabIndex: null,
		disabled: this._disabled,
	};

	constructor() {
		brnDefaultButtonType();
	}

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
