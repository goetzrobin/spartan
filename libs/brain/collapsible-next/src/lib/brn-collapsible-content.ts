import {
	afterNextRender,
	booleanAttribute,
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
import { brnObserveCollapsibleContent } from './brn-collapsible-dom';
import { brnCollapsibleParent, type BrnCollapsiblePanelRef } from './brn-collapsible-token';
import {
	brnCollapsibleEndingStyle,
	brnCollapsibleEntering,
	brnCollapsibleExiting,
	brnCollapsibleHidden,
	brnCollapsibleNaturalHeight,
	brnCollapsibleNaturalWidth,
	brnCollapsiblePanelHeight,
	brnCollapsiblePanelWidth,
	brnCollapsibleStartingStyle,
} from './model/brn-collapsible-derived';

function optionalId(value: string | null | undefined): string | null {
	return value === undefined || value === '' ? null : value;
}

@Directive({
	selector: '[brnCollapsibleContent],brn-collapsible-content',
	exportAs: 'brnCollapsibleContent',
	host: {
		'[id]': 'id() ?? _collapsible.generatedContentId',
		'[attr.hidden]': '_hidden()',
		'[attr.data-state]': '_collapsible.state()',
		'[attr.data-open]': '_collapsible.isExpanded() ? "" : null',
		'[attr.data-closed]': '_collapsible.isExpanded() ? null : ""',
		'[attr.data-disabled]': '_collapsible.disabled() ? "" : null',
		'[attr.data-orientation]': '_collapsible.orientation()',
		'[attr.data-starting-style]': '_startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_endingStyle() ? "" : null',
		'[attr.data-enter]': '_entering() ? "" : null',
		'[attr.data-exit]': '_exiting() ? "" : null',
		'[style.--collapsible-panel-height]': '_panelHeight()',
		'[style.--collapsible-panel-width]': '_panelWidth()',
		'[style.--brn-collapsible-content-height.px]': '_naturalHeight()',
		'[style.--brn-collapsible-content-width.px]': '_naturalWidth()',
		'(beforematch)': '_found($event)',
	},
})
export class BrnCollapsibleContent implements BrnCollapsiblePanelRef, OnChanges, OnInit {
	protected readonly _collapsible = brnCollapsibleParent('content');
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _destroyRef = inject(DestroyRef);

	public readonly id = input<string | null, string | null | undefined>(null, { transform: optionalId });
	public readonly hiddenUntilFound = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _hidden = computed(() => brnCollapsibleHidden(this._collapsible.machine()));
	protected readonly _startingStyle = computed(() => brnCollapsibleStartingStyle(this._collapsible.machine()));
	protected readonly _endingStyle = computed(() => brnCollapsibleEndingStyle(this._collapsible.machine()));
	protected readonly _entering = computed(() => brnCollapsibleEntering(this._collapsible.machine()));
	protected readonly _exiting = computed(() => brnCollapsibleExiting(this._collapsible.machine()));
	protected readonly _panelHeight = computed(() => brnCollapsiblePanelHeight(this._collapsible.machine()));
	protected readonly _panelWidth = computed(() => brnCollapsiblePanelWidth(this._collapsible.machine()));
	protected readonly _naturalHeight = computed(() => brnCollapsibleNaturalHeight(this._collapsible.machine()));
	protected readonly _naturalWidth = computed(() => brnCollapsibleNaturalWidth(this._collapsible.machine()));

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._collapsible.send({ type: 'panel-detached', panel: this });
		});
		afterNextRender(() => {
			brnObserveCollapsibleContent(this.element, this._destroyRef, () => {
				this._collapsible.send({ type: 'content-changed', panel: this });
			});
		});
	}

	ngOnInit(): void {
		this._collapsible.send({
			type: 'panel-attached',
			panel: this,
			id: this.id(),
			hiddenUntilFound: this.hiddenUntilFound(),
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnCollapsibleContent>): void {
		if (!Object.values(changes).some((change) => !change.firstChange)) return;
		this._collapsible.send({
			type: 'panel-input-changed',
			panel: this,
			id: this.id(),
			hiddenUntilFound: this.hiddenUntilFound(),
		});
	}

	protected _found(event: Event): void {
		if (event.target !== this.element) return;
		this._collapsible.send({ type: 'match-found', panel: this, source: event });
	}
}
