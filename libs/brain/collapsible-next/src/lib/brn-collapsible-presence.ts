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
	untracked,
	ViewContainerRef,
} from '@angular/core';
import { brnCollapsibleParent, type BrnCollapsiblePresenceRef } from './brn-collapsible-token';

@Directive({
	selector: 'ng-template[brnCollapsiblePresence]',
	exportAs: 'brnCollapsiblePresence',
})
export class BrnCollapsiblePresence implements BrnCollapsiblePresenceRef, OnChanges, OnInit {
	private readonly _collapsible = brnCollapsibleParent('presence');
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _changes = inject(ChangeDetectorRef);
	private readonly _destroyRef = inject(DestroyRef);

	public readonly keepMounted = input<boolean, unknown>(false, {
		alias: 'brnCollapsiblePresenceKeepMounted',
		transform: booleanAttribute,
	});

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._collapsible.send({ type: 'presence-detached', presence: this });
		});
	}

	ngOnInit(): void {
		this._collapsible.send({ type: 'presence-attached', presence: this, keepMounted: this.keepMounted() });
	}

	ngOnChanges(changes: SimpleChanges<BrnCollapsiblePresence>): void {
		if (changes.keepMounted === undefined || changes.keepMounted.firstChange) return;
		this._collapsible.send({ type: 'presence-input-changed', presence: this, keepMounted: this.keepMounted() });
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
