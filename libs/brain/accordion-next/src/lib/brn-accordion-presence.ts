import {
	booleanAttribute,
	ChangeDetectorRef,
	DestroyRef,
	Directive,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	TemplateRef,
	ViewContainerRef,
} from '@angular/core';
import type { BrnCollapsiblePresenceRef } from '@spartan-ng/brain/collapsible-next';
import { injectBrnAccordion, injectBrnAccordionItem } from './brn-accordion-token';

function optionalBoolean(value: unknown): boolean | null {
	return value === undefined || value === null ? null : booleanAttribute(value);
}

@Directive({
	selector: 'ng-template[brnAccordionPresence]',
	exportAs: 'brnAccordionPresence',
})
export class BrnAccordionPresence implements BrnCollapsiblePresenceRef, OnChanges, OnInit {
	private readonly _item = injectBrnAccordionItem();
	private readonly _accordion = injectBrnAccordion();
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _changes = inject(ChangeDetectorRef);

	public readonly keepMounted = input<boolean | null, unknown>(null, {
		alias: 'brnAccordionPresenceKeepMounted',
		transform: optionalBoolean,
	});

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._accordion.send({ type: 'presence-detached', item: this._item, presence: this });
		});
	}

	ngOnInit(): void {
		this._accordion.send({
			type: 'presence-attached',
			item: this._item,
			presence: this,
			keepMounted: this.keepMounted(),
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnAccordionPresence>): void {
		if (changes.keepMounted === undefined || changes.keepMounted.firstChange) return;
		this._accordion.send({
			type: 'presence-input-changed',
			item: this._item,
			presence: this,
			keepMounted: this.keepMounted(),
		});
	}

	public mount(): void {
		this._viewContainer.createEmbeddedView(this._template);
		this._changes.markForCheck();
	}

	public unmount(): void {
		this._viewContainer.clear();
	}
}
