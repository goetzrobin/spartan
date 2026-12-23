import {
	ChangeDetectorRef,
	DestroyRef,
	Directive,
	inject,
	type OnInit,
	TemplateRef,
	ViewContainerRef,
} from '@angular/core';
import { type BrnAccordionLazyRef, injectBrnAccordion, injectBrnAccordionItem } from './brn-accordion-token';

@Directive({
	selector: 'ng-template[brnAccordionPanelLazy]',
	exportAs: 'brnAccordionPanelLazy',
})
export class BrnAccordionPanelLazy implements BrnAccordionLazyRef, OnInit {
	private readonly _item = injectBrnAccordionItem();
	private readonly _accordion = injectBrnAccordion();
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _changes = inject(ChangeDetectorRef);
	private readonly _destroyRef = inject(DestroyRef);

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._accordion.send({ type: 'lazy-detached', item: this._item, lazy: this });
		});
	}

	ngOnInit(): void {
		this._accordion.send({ type: 'lazy-attached', item: this._item, lazy: this });
	}

	public render(): void {
		if (this._destroyRef.destroyed) return;
		this._viewContainer.createEmbeddedView(this._template);
		this._changes.markForCheck();
	}
}
