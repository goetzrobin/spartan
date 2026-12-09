import {
	ChangeDetectorRef,
	DestroyRef,
	Directive,
	inject,
	type OnInit,
	TemplateRef,
	ViewContainerRef,
} from '@angular/core';
import { BrnTabsContent } from './brn-tabs-content';
import { brnTabsParent, type BrnTabsPresenceRef } from './brn-tabs-token';

@Directive({
	selector: 'ng-template[brnTabsContentLazy]',
	exportAs: 'brnTabsContentLazy',
})
export class BrnTabsContentLazy implements BrnTabsPresenceRef, OnInit {
	private readonly _root = brnTabsParent('content');
	private readonly _content = inject(BrnTabsContent);
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _changes = inject(ChangeDetectorRef);

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._root.send({ type: 'presence-removed', presence: this });
		});
	}

	ngOnInit(): void {
		this._root.send({ type: 'lazy-added', presence: this, panel: this._content });
	}

	public mount(): void {
		this._viewContainer.createEmbeddedView(this._template);
		this._changes.markForCheck();
	}

	public unmount(): void {
		this._viewContainer.clear();
	}
}
