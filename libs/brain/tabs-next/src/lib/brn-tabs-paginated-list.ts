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
	output,
	type Signal,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { brnPx, type BrnPx } from '@spartan-ng/brain/core';
import { BrnTabsList, brnTabsOptionalBoolean } from './brn-tabs-list';
import { brnObserveTabsPaging, brnTabsLabelAt, brnTabsPagingElementsOf } from './brn-tabs-paging-dom';
import { brnCreateTabsPaging } from './brn-tabs-paging-program';
import { BRN_TABS_PAGING, BRN_TABS_PAGING_OUTPUTS, type BrnTabsPagingOutputs, brnTabsParent } from './brn-tabs-token';
import { brnTabsActiveTab, brnTabsRegistered, brnTabsTabDisabled } from './model/brn-tabs-derived';
import type { BrnTabsPagingMetrics, BrnTabsPagingState, BrnTabsScrollDirection } from './model/brn-tabs-paging-model';
import { brnTabsPagingAtEnd, brnTabsPagingAtStart, brnTabsPagingOffset } from './model/brn-tabs-paging-steps';

const ENTER = 'Enter';
const SPACE = ' ';
const UNREGISTERED = -1;

@Directive({
	selector: '[brnTabsPaginatedList]',
	exportAs: 'brnTabsPaginatedList',
	providers: [
		{ provide: BRN_TABS_PAGING, useFactory: brnCreateTabsPaging },
		{ provide: BRN_TABS_PAGING_OUTPUTS, useExisting: forwardRef(() => BrnTabsPaginatedList) },
	],
	hostDirectives: [BrnTabsList],
	host: {
		'(mouseleave)': '_pointerLeft()',
		'(focusin)': '_focusedIn($event)',
		'(keydown)': '_keyDown($event)',
	},
})
export class BrnTabsPaginatedList implements BrnTabsPagingOutputs, OnChanges {
	private readonly _root = brnTabsParent('paginated list');
	private readonly _paging = inject(BRN_TABS_PAGING, { self: true });
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	private readonly _list = inject(BrnTabsList, { self: true });

	public readonly disablePagination = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly activateOnFocus = input<boolean | null, unknown>(null, { transform: brnTabsOptionalBoolean });

	public readonly selectFocusedIndex = output<number>();
	public readonly indexFocused = output<number>();

	public readonly state: Signal<BrnTabsPagingState> = this._paging.state;
	public readonly showPaginationControls: Signal<boolean> = computed(() => this.state().mode === 'paginated');
	public readonly disableScrollBefore: Signal<boolean> = computed(() => brnTabsPagingAtStart(this.state()));
	public readonly disableScrollAfter: Signal<boolean> = computed(() => brnTabsPagingAtEnd(this.state()));
	public readonly scrollDistance: Signal<BrnPx> = computed(() => this.state().distance);
	public readonly offset: Signal<BrnPx> = computed(() => brnTabsPagingOffset(this.state()));

	constructor() {
		const destroyRef = inject(DestroyRef);
		afterNextRender(() => {
			const elements = brnTabsPagingElementsOf(this._element);
			if (elements !== null) {
				brnObserveTabsPaging(elements, destroyRef, () => {
					this._paging.send({ type: 'layout-changed' });
				});
			}
			this._paging.send({ type: 'track-rendered' });
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnTabsPaginatedList>): void {
		if (changes.activateOnFocus !== undefined) this._list.changeInputs({ activateOnFocus: this.activateOnFocus() });
		if (changes.disablePagination !== undefined) {
			this._paging.send({ type: 'disabled-input-changed', disabled: this.disablePagination() });
		}
	}

	public updatePagination(): void {
		this._paging.send({ type: 'program-measure' });
	}

	public scrollTo(position: number): void {
		this._paging.send({ type: 'program-scroll', position: brnPx(position), metrics: this.metrics() });
	}

	public reveal(label: HTMLElement): void {
		this._paging.send({ type: 'program-reveal', label });
	}

	public page(toward: BrnTabsScrollDirection): void {
		this._paging.send({ type: 'program-page', toward, metrics: this.metrics() });
	}

	public stopScrolling(): void {
		this._paging.send({ type: 'program-hold-stop' });
	}

	public metrics(): BrnTabsPagingMetrics | null {
		return this._paging.metrics();
	}

	protected _pointerLeft(): void {
		this._paging.send({ type: 'pointer-left' });
	}

	protected _focusedIn(event: FocusEvent): void {
		const label = brnTabsLabelAt(event.target, this._element);
		const index = label === null ? UNREGISTERED : this._indexOf(label);
		if (label === null || index === UNREGISTERED) return;
		this._paging.send({ type: 'label-focused', label, index });
	}

	protected _keyDown(event: KeyboardEvent): void {
		if (event.key !== ENTER && event.key !== SPACE) return;
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const label = brnTabsLabelAt(event.target, this._element);
		if (label === null) return;
		const machine = untracked(() => this._root.machine());
		const tab = brnTabsRegistered(machine).find((candidate) => candidate.element === label);
		if (tab === undefined) return;
		this._paging.send({
			type: 'label-key-activated',
			index: this._indexOf(label),
			selected: brnTabsActiveTab(machine) === tab,
			disabled: brnTabsTabDisabled(machine, tab),
		});
	}

	private _indexOf(label: HTMLElement): number {
		return brnTabsRegistered(untracked(() => this._root.machine())).findIndex((tab) => tab.element === label);
	}
}
