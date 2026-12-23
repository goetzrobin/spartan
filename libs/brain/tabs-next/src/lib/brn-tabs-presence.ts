import {
	booleanAttribute,
	ChangeDetectorRef,
	DestroyRef,
	Directive,
	inject,
	input,
	type OnChanges,
	type OnInit,
	TemplateRef,
	untracked,
	ViewContainerRef,
} from '@angular/core';
import { brnTabsParent, type BrnTabsPresenceRef, type BrnTabsRootRef } from './brn-tabs-token';
import type { BrnTabsSlotPolicy } from './model/brn-tabs-model';

@Directive({
	selector: 'ng-template[brnTabsPresence]',
	exportAs: 'brnTabsPresence',
})
export class BrnTabsPresence<T = unknown> implements BrnTabsPresenceRef, OnChanges, OnInit {
	public readonly tabs: BrnTabsRootRef = brnTabsParent('presence');
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _viewContainer = inject(ViewContainerRef);
	private readonly _changes = inject(ChangeDetectorRef);
	private readonly _destroyRef = inject(DestroyRef);

	public readonly value = input.required<T>({ alias: 'brnTabsPresence' });
	public readonly keepMounted = input<boolean, unknown>(false, {
		alias: 'brnTabsPresenceKeepMounted',
		transform: booleanAttribute,
	});

	constructor() {
		this._destroyRef.onDestroy(() => {
			this.tabs.send({ type: 'presence-removed', presence: this });
		});
	}

	ngOnInit(): void {
		this.tabs.send({
			type: 'presence-added',
			presence: this,
			value: this.value(),
			policy: this._policy(),
		});
	}

	ngOnChanges(): void {
		this.tabs.send({
			type: 'presence-input-changed',
			presence: this,
			value: this.value(),
			policy: this._policy(),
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

	private _policy(): BrnTabsSlotPolicy {
		return this.keepMounted() ? 'always' : 'while-selected';
	}
}
