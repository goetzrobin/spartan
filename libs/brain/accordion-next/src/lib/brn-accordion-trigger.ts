import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { brnCollapsibleControls } from '@spartan-ng/brain/collapsible-next';
import { BRN_TEXT_DIRECTION, type BrnNativeButtonType, brnOwnEvent } from '@spartan-ng/brain/core';
import { brnAccordionModified, brnAccordionTextDirectionOf } from './brn-accordion-dom';
import { type BrnAccordionTriggerRef, injectBrnAccordion, injectBrnAccordionItem } from './brn-accordion-token';
import { brnAccordionKeyOf } from './model/brn-accordion-keys';

function optionalId(value: string | null | undefined): string | undefined {
	return value === null || value === '' ? undefined : value;
}

@Directive({
	selector: 'button[brnAccordionTrigger]',
	exportAs: 'brnAccordionTrigger',
	host: {
		'[id]': '_item.triggerId()',
		'[type]': 'type()',
		'[attr.data-panel-open]': '_item.isOpen() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-orientation]': '_item.accordion.orientation()',
		'[attr.data-index]': '_item.index()',
		'[attr.disabled]': '_disabled() ? true : undefined',
		'[attr.aria-disabled]': '_item.isLocked() ? "true" : null',
		'[attr.aria-expanded]': '_item.isOpen()',
		'[attr.aria-controls]': '_controls()',
		'(click)': '_pressed($event)',
		'(keydown)': '_keyPressed($event)',
	},
})
export class BrnAccordionTrigger implements BrnAccordionTriggerRef, OnChanges, OnInit {
	protected readonly _item = injectBrnAccordionItem();
	private readonly _accordion = injectBrnAccordion();
	private readonly _direction = inject(BRN_TEXT_DIRECTION, { optional: true });
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: optionalId });
	public readonly type = input<BrnNativeButtonType>('button');
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _disabled = computed(() => this.disabled() || this._item.isDisabled());
	protected readonly _controls = computed(() =>
		brnCollapsibleControls(this._item.panel(), this._item.generatedContentId),
	);

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._accordion.send({ type: 'trigger-detached', item: this._item, trigger: this });
		});
	}

	ngOnInit(): void {
		this._accordion.send({
			type: 'trigger-attached',
			item: this._item,
			trigger: this,
			id: this.id() ?? null,
			disabled: this.disabled(),
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnAccordionTrigger>): void {
		const inputs = [changes.id, changes.disabled];
		if (!inputs.some((change) => change !== undefined && !change.firstChange)) return;
		this._accordion.send({
			type: 'trigger-input-changed',
			item: this._item,
			trigger: this,
			id: this.id() ?? null,
			disabled: this.disabled(),
		});
	}

	public toggle(): void {
		this._accordion.send({
			type: 'panel-event',
			item: this._item,
			event: { type: 'trigger-toggle', source: brnOwnEvent(), triggerDisabled: this.disabled() },
		});
	}

	protected _pressed(event: Event): void {
		this._accordion.send({
			type: 'panel-event',
			item: this._item,
			event: { type: 'trigger-pressed', source: event, triggerDisabled: this.disabled() },
		});
	}

	protected _keyPressed(event: KeyboardEvent): void {
		const key = brnAccordionKeyOf(event.key);
		if (key === null) return;
		this._accordion.send({
			type: 'trigger-key-pressed',
			item: this._item,
			trigger: this,
			key,
			modified: brnAccordionModified(event),
			cancelled: event.defaultPrevented,
			direction: this._direction?.() ?? brnAccordionTextDirectionOf(this.element),
			source: event,
		});
	}
}
