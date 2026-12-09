import {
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
import { BrnIds } from '@spartan-ng/brain/core';
import { BrnTabsPresence } from './brn-tabs-presence';
import { brnTabsParent, type BrnTabsDomParts, type BrnTabsPanelRef, type BrnTabsRootRef } from './brn-tabs-token';
import {
	brnTabsPanelIndex,
	brnTabsPanelOpen,
	brnTabsPanelSlot,
	brnTabsSlotMounted,
	brnTabsSlotStatus,
	brnTabsTabIdOfPanel,
} from './model/brn-tabs-derived';
import type { BrnTabsPanelValue } from './model/brn-tabs-model';

function optionalValue<T>(value: T | undefined | ''): T | undefined {
	return value === '' ? undefined : value;
}

function ownPresence(root: BrnTabsRootRef): BrnTabsPresence | null {
	const presence = inject(BrnTabsPresence, { optional: true });
	return presence !== null && presence.tabs === root ? presence : null;
}

@Directive({
	selector: '[brnTabsContent]',
	exportAs: 'brnTabsContent',
	host: {
		role: 'tabpanel',
		'[id]': 'panelId()',
		'[attr.aria-labelledby]': '_tabId()',
		'[attr.hidden]': '_hidden() ? "" : null',
		'[attr.tabindex]': 'open() ? 0 : -1',
		'[attr.inert]': 'open() ? null : ""',
		'[attr.data-index]': '_index()',
		'[attr.data-hidden]': '_hidden() ? "" : null',
		'[attr.data-orientation]': '_orientation()',
		'[attr.data-activation-direction]': '_direction()',
		'[attr.data-starting-style]': '_status() === "starting" ? "" : null',
		'[attr.data-ending-style]': '_status() === "ending" ? "" : null',
	},
})
export class BrnTabsContent<T = unknown> implements BrnTabsPanelRef, OnChanges, OnInit {
	private readonly _root = brnTabsParent('content');
	private readonly _presence = ownPresence(this._root);
	private readonly _generatedId = inject(BrnIds).next('brn-tabs-content-');
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly contentFor = input<T | undefined, T | undefined | ''>(undefined, {
		alias: 'brnTabsContent',
		transform: optionalValue,
	});
	public readonly id = input<string | null>(null);

	public readonly value = computed(() => {
		const own = this.contentFor();
		return this._presence === null ? (own as T) : (this._presence.value() as T);
	});
	public readonly panelId = computed(() => this.id() ?? this._generatedId);
	public readonly open = computed(() => brnTabsPanelOpen(this._root.machine(), this));
	protected readonly _slot = computed(() => brnTabsPanelSlot(this._root.machine(), this));
	protected readonly _hidden = computed(() => !brnTabsSlotMounted(this._slot()));
	protected readonly _status = computed(() => brnTabsSlotStatus(this._slot()));
	protected readonly _index = computed(() => brnTabsPanelIndex(this._root.machine(), this));
	protected readonly _tabId = computed(() => brnTabsTabIdOfPanel(this._root.machine(), this));
	protected readonly _orientation = computed(() => this._root.machine().orientation);
	protected readonly _direction = computed(() => this._root.machine().direction);

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this._root.send({ type: 'panel-removed', panel: this });
		});
	}

	ngOnInit(): void {
		this._root.send({
			type: 'panel-added',
			panel: this,
			value: this._given(),
			id: this.panelId(),
			presence: this._presence,
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnTabsContent<T>>): void {
		if (!Object.values(changes).some((change) => !change.firstChange)) return;
		this._root.send({
			type: 'panel-input-changed',
			panel: this,
			value: this._given(),
			id: this.panelId(),
		});
	}

	private _given(): BrnTabsPanelValue<BrnTabsDomParts> {
		const own = this.contentFor();
		return own === undefined && this._presence !== null ? { kind: 'inherited' } : { kind: 'own', value: own };
	}
}
