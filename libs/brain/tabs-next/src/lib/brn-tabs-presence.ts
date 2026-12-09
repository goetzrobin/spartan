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
import { brnTabsParent, type BrnTabsPresenceRef } from './brn-tabs-token';
import type { BrnTabsMountPolicy } from './model/brn-tabs-model';

@Directive({
	selector: 'ng-template[brnTabsPresence]',
	exportAs: 'brnTabsPresence',
})
export class BrnTabsPresence<T = unknown> implements BrnTabsPresenceRef, OnChanges, OnInit {
	private readonly _root = brnTabsParent('presence');
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _changes = inject(ChangeDetectorRef);

	public readonly value = input.required<T>({ alias: 'brnTabsPresence' });
	public readonly keepMounted = input<boolean, unknown>(false, {
		alias: 'brnTabsPresenceKeepMounted',
		transform: booleanAttribute,
	});

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._root.send({ type: 'presence-removed', presence: this });
		});
	}

	ngOnInit(): void {
		this._root.send({
			type: 'presence-added',
			presence: this,
			value: this.value(),
			policy: this._policy(),
			panel: null,
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnTabsPresence<T>>): void {
		if (!Object.values(changes).some((change) => !change.firstChange)) return;
		this._root.send({
			type: 'presence-input-changed',
			presence: this,
			value: this.value(),
			policy: this._policy(),
		});
	}

	public mount(): void {
		this._viewContainer.createEmbeddedView(this._template);
		this._changes.markForCheck();
	}

	public unmount(): void {
		this._viewContainer.clear();
	}

	private _policy(): BrnTabsMountPolicy {
		return this.keepMounted() ? 'always' : 'while-selected';
	}
}
