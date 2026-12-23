import {
	ChangeDetectorRef,
	DestroyRef,
	Directive,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
	TemplateRef,
	untracked,
	ViewContainerRef,
} from '@angular/core';
import type { BrnCollapsiblePresenceRef } from '@spartan-ng/brain/collapsible-next';
import { brnOptionalBoolean } from '@spartan-ng/brain/core';
import { injectBrnAccordion, injectBrnAccordionItem } from './brn-accordion-token';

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
	private readonly _destroyRef = inject(DestroyRef);

	public readonly keepMounted = input<boolean | undefined, unknown>(undefined, {
		alias: 'brnAccordionPresenceKeepMounted',
		transform: brnOptionalBoolean,
	});

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._accordion.send({ type: 'presence-detached', item: this._item, presence: this });
		});
	}

	ngOnInit(): void {
		this._accordion.send({
			type: 'presence-attached',
			item: this._item,
			presence: this,
			keepMounted: this.keepMounted() ?? null,
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnAccordionPresence>): void {
		if (changes.keepMounted === undefined || changes.keepMounted.firstChange) return;
		this._accordion.send({
			type: 'presence-input-changed',
			item: this._item,
			presence: this,
			keepMounted: this.keepMounted() ?? null,
		});
	}

	public mount(): void {
		if (this._destroyRef.destroyed) return;
		this._viewContainer.createEmbeddedView(this._template);
		this._changes.markForCheck();
	}

	public render(): void {
		untracked(() => this._viewContainer.get(0)?.detectChanges());
	}

	public unmount(): void {
		this._viewContainer.clear();
	}
}
