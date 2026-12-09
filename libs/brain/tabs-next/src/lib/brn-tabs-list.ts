import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type SimpleChanges,
} from '@angular/core';
import { BrnCompositeRoot, provideBrnCompositeConfig } from '@spartan-ng/brain/composite-next';
import { brnObserveTabsLayout } from './brn-tabs-dom';
import {
	BRN_TABS_LIST,
	BRN_TABS_PAGING,
	BRN_TABS_ROOT,
	brnTabsParent,
	type BrnTabsListHost,
	type BrnTabsListRef,
} from './brn-tabs-token';

export function brnTabsOptionalBoolean(value: unknown): boolean | null {
	return value === undefined || value === null ? null : booleanAttribute(value);
}

@Directive({
	selector: '[brnTabsList]',
	exportAs: 'brnTabsList',
	providers: [
		{ provide: BRN_TABS_LIST, useExisting: forwardRef(() => BrnTabsList) },
		provideBrnCompositeConfig(() => {
			const root = inject(BRN_TABS_ROOT);
			const list = inject(BrnTabsList);
			return {
				orientation: () => root.machine().orientation,
				loopFocus: () => list.loopFocus(),
				enableHomeAndEndKeys: () => true,
			};
		}),
	],
	hostDirectives: [BrnCompositeRoot],
	host: {
		role: 'tablist',
		'[attr.aria-orientation]': '_orientation() === "vertical" ? "vertical" : null',
		'[attr.data-orientation]': '_orientation()',
		'[attr.data-activation-direction]': '_direction()',
	},
})
export class BrnTabsList implements BrnTabsListHost, OnChanges {
	private readonly _root = brnTabsParent('list');
	private readonly _destroyRef = inject(DestroyRef);
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _paging = inject(BRN_TABS_PAGING, { optional: true, self: true });
	private readonly _ref: BrnTabsListRef = {
		element: this.element,
		reveal: (label) => {
			this._paging?.send({ type: 'active-label-changed', label });
		},
		keyActivated: (index) => {
			this._paging?.send({ type: 'label-key-activated', index });
		},
	};

	public readonly activateOnFocus = input<boolean | null, unknown>(null, { transform: brnTabsOptionalBoolean });
	public readonly loopFocus = input<boolean, unknown>(true, { transform: booleanAttribute });

	protected readonly _orientation = computed(() => this._root.machine().orientation);
	protected readonly _direction = computed(() => this._root.machine().direction);

	constructor() {
		this._root.send({ type: 'list-added', list: this._ref });
		this._destroyRef.onDestroy(() => {
			this._root.send({ type: 'list-removed', list: this._ref });
		});
		afterNextRender(() => {
			brnObserveTabsLayout(this.element, this._destroyRef, () => {
				this._root.send({ type: 'layout-changed' });
			});
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnTabsList>): void {
		if (changes.activateOnFocus !== undefined) this.changeInputs({ activateOnFocus: this.activateOnFocus() });
	}

	public changeInputs(inputs: { readonly activateOnFocus: boolean | null }): void {
		this._root.send({ type: 'activate-on-focus-input-changed', value: inputs.activateOnFocus });
	}
}
