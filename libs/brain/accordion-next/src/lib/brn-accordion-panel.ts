import {
	afterNextRender,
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
import {
	brnCollapsibleEndingStyle,
	brnCollapsibleEntering,
	brnCollapsibleExiting,
	brnCollapsibleHidden,
	brnCollapsibleNaturalHeight,
	brnCollapsibleNaturalWidth,
	brnCollapsiblePanelHeight,
	type BrnCollapsiblePanelRef,
	brnCollapsiblePanelWidth,
	brnCollapsibleStartingStyle,
	brnObserveCollapsiblePanel,
} from '@spartan-ng/brain/collapsible-next';
import { brnOptionalBoolean } from '@spartan-ng/brain/core';
import { BrnAccordionPresence } from './brn-accordion-presence';
import { injectBrnAccordion, injectBrnAccordionItem } from './brn-accordion-token';

function optionalId(value: string | null | undefined): string | undefined {
	return value === null || value === '' ? undefined : value;
}

@Directive({
	selector: '[brnAccordionPanel],brn-accordion-panel',
	exportAs: 'brnAccordionPanel',
	host: {
		role: 'region',
		'[id]': 'id() ?? _item.generatedContentId',
		'[attr.aria-labelledby]': '_item.triggerId()',
		'[attr.hidden]': '_hidden()',
		'[attr.data-open]': '_item.isOpen() ? "" : null',
		'[attr.data-closed]': '_item.isOpen() ? null : ""',
		'[attr.data-disabled]': '_item.isDisabled() ? "" : null',
		'[attr.data-orientation]': '_item.accordion.orientation()',
		'[attr.data-index]': '_item.index()',
		'[attr.data-starting-style]': '_startingStyle() ? "" : null',
		'[attr.data-ending-style]': '_endingStyle() ? "" : null',
		'[attr.data-enter]': '_entering() ? "" : null',
		'[attr.data-exit]': '_exiting() ? "" : null',
		'[style.--accordion-panel-height]': '_panelHeight()',
		'[style.--accordion-panel-width]': '_panelWidth()',
		'[style.--brn-accordion-content-height.px]': '_naturalHeight()',
		'[style.--brn-accordion-content-width.px]': '_naturalWidth()',
		'(beforematch)': '_found($event)',
	},
})
export class BrnAccordionPanel implements BrnCollapsiblePanelRef, OnChanges, OnInit {
	protected readonly _item = injectBrnAccordionItem();
	private readonly _accordion = injectBrnAccordion();
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly presence = inject(BrnAccordionPresence, { optional: true });
	private readonly _destroyRef = inject(DestroyRef);

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: optionalId });
	public readonly hiddenUntilFound = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });

	protected readonly _hidden = computed(() => brnCollapsibleHidden(this._item.panel()));
	protected readonly _startingStyle = computed(() => brnCollapsibleStartingStyle(this._item.panel()));
	protected readonly _endingStyle = computed(() => brnCollapsibleEndingStyle(this._item.panel()));
	protected readonly _entering = computed(() => brnCollapsibleEntering(this._item.panel()));
	protected readonly _exiting = computed(() => brnCollapsibleExiting(this._item.panel()));
	protected readonly _panelHeight = computed(() => brnCollapsiblePanelHeight(this._item.panel()));
	protected readonly _panelWidth = computed(() => brnCollapsiblePanelWidth(this._item.panel()));
	protected readonly _naturalHeight = computed(() => brnCollapsibleNaturalHeight(this._item.panel()));
	protected readonly _naturalWidth = computed(() => brnCollapsibleNaturalWidth(this._item.panel()));

	constructor() {
		this._destroyRef.onDestroy(() => {
			this._accordion.send({ type: 'panel-detached', item: this._item, panel: this });
		});
		afterNextRender(() => {
			brnObserveCollapsiblePanel(this.element, this._destroyRef, () => {
				this._accordion.send({
					type: 'panel-event',
					item: this._item,
					event: { type: 'content-changed', panel: this },
				});
			});
		});
	}

	ngOnInit(): void {
		this._accordion.send({
			type: 'panel-attached',
			item: this._item,
			panel: this,
			id: this.id() ?? null,
			hiddenUntilFound: this.hiddenUntilFound() ?? null,
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnAccordionPanel>): void {
		if (!Object.values(changes).some((change) => !change.firstChange)) return;
		this._accordion.send({
			type: 'panel-input-changed',
			item: this._item,
			panel: this,
			id: this.id() ?? null,
			hiddenUntilFound: this.hiddenUntilFound() ?? null,
		});
	}

	protected _found(event: Event): void {
		if (event.target !== this.element) return;
		this._accordion.send({
			type: 'panel-event',
			item: this._item,
			event: { type: 'match-found', panel: this, source: event },
		});
	}
}
