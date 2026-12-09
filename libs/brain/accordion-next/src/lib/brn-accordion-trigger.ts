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
import { type BrnAccordionTriggerRef, injectBrnAccordion, injectBrnAccordionItem } from './brn-accordion-token';

function optionalId(value: string | null | undefined): string | null {
	return value === undefined || value === '' ? null : value;
}

@Directive({
	selector: 'button[brnAccordionTrigger]',
	exportAs: 'brnAccordionTrigger',
	host: {
		'[id]': '_item.triggerId()',
		'[type]': 'type()',
		'[attr.data-state]': '_item.state()',
		'[attr.data-panel-open]': '_item.isOpen() ? "" : null',
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'[attr.data-orientation]': '_item.accordion.orientation()',
		'[attr.data-index]': '_item.index()',
		'[attr.disabled]': '_disabled() ? true : undefined',
		'[attr.aria-disabled]': '_item.isLocked() ? "true" : null',
		'[attr.aria-expanded]': '_item.isOpen()',
		'[attr.aria-controls]': '_controls()',
		'(click)': '_pressed($event)',
	},
})
export class BrnAccordionTrigger implements BrnAccordionTriggerRef, OnChanges, OnInit {
	protected readonly _item = injectBrnAccordionItem();
	private readonly _accordion = injectBrnAccordion();
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly id = input<string | null, string | null | undefined>(null, { transform: optionalId });
	public readonly type = input<'button' | 'submit' | 'reset'>('button');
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
		this._accordion.send({ type: 'trigger-attached', item: this._item, trigger: this, id: this.id() });
	}

	ngOnChanges(changes: SimpleChanges<BrnAccordionTrigger>): void {
		if (changes.id === undefined || changes.id.firstChange) return;
		this._accordion.send({ type: 'trigger-input-changed', item: this._item, trigger: this, id: this.id() });
	}

	public toggle(): void {
		this._accordion.send({
			type: 'panel-event',
			item: this._item,
			event: { type: 'program-toggle', triggerDisabled: this.disabled() },
		});
	}

	protected _pressed(event: Event): void {
		this._accordion.send({
			type: 'panel-event',
			item: this._item,
			event: { type: 'trigger-pressed', source: event, triggerDisabled: this.disabled() },
		});
	}
}
