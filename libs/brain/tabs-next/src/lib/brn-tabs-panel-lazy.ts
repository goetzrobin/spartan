import {
	ChangeDetectorRef,
	DestroyRef,
	Directive,
	inject,
	type OnInit,
	TemplateRef,
	untracked,
	ViewContainerRef,
} from '@angular/core';
import { BrnTabsPanel } from './brn-tabs-panel';
import { brnTabsParent, type BrnTabsPresenceRef } from './brn-tabs-token';

@Directive({
	selector: 'ng-template[brnTabsPanelLazy]',
	exportAs: 'brnTabsPanelLazy',
})
export class BrnTabsPanelLazy implements BrnTabsPresenceRef, OnInit {
	private readonly _root = brnTabsParent('panel');
	private readonly _content = inject(BrnTabsPanel);
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _changes = inject(ChangeDetectorRef);
	private readonly _destroyRef = inject(DestroyRef);

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._root.send({ type: 'presence-removed', presence: this });
		});
	}

	ngOnInit(): void {
		this._root.send({ type: 'lazy-added', presence: this, panel: this._content });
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
