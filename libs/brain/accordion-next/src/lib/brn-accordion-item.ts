import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	Injector,
	input,
	NgZone,
	type OnChanges,
	type OnInit,
	output,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import {
	brnCollapsibleEndingStyle,
	type BrnCollapsibleRunTarget,
	brnCollapsibleStartingStyle,
	type BrnCollapsibleTimeCommand,
	brnCollapsibleTimeEnded,
} from '@spartan-ng/brain/collapsible-next';
import { BrnIds } from '@spartan-ng/brain/core';
import { BrnTimeExecutor } from '@spartan-ng/brain/popover-next';
import {
	BRN_ACCORDION_CLOSED_PANEL,
	type BrnAccordionDataState,
	type BrnAccordionItemChangeDetails,
	type BrnAccordionItemRef,
	type BrnAccordionParts,
	injectBrnAccordion,
	provideBrnAccordionItem,
} from './brn-accordion-token';
import {
	brnAccordionIndexOf,
	brnAccordionItemLocked,
	brnAccordionItemOpen,
	brnAccordionPanelOf,
	brnAccordionTriggerId,
} from './model/brn-accordion-derived';
import { brnAccordionPanelEventOf } from './model/brn-accordion-parts';

@Directive({
	selector: '[brnAccordionItem],brn-accordion-item',
	exportAs: 'brnAccordionItem',
	providers: [provideBrnAccordionItem(BrnAccordionItem)],
	host: {
		'[attr.data-state]': 'state()',
		'[attr.data-open]': 'isOpen() ? "" : null',
		'[attr.data-closed]': 'isOpen() ? null : ""',
		'[attr.data-disabled]': 'isDisabled() ? "" : null',
		'[attr.data-orientation]': 'accordion.orientation()',
		'[attr.data-index]': 'index()',
		'[attr.data-starting-style]': 'startingStyle() ? "" : null',
		'[attr.data-ending-style]': 'endingStyle() ? "" : null',
	},
})
export class BrnAccordionItem implements BrnAccordionItemRef, OnChanges, OnInit {
	public readonly accordion = injectBrnAccordion();
	public readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _destroyRef = inject(DestroyRef);
	private readonly _ids = inject(BrnIds);
	private readonly _time: BrnTimeExecutor<BrnCollapsibleTimeCommand> = new BrnTimeExecutor<BrnCollapsibleTimeCommand>({
		destroyRef: this._destroyRef,
		zone: inject(NgZone),
		finished: (ended) => {
			brnCollapsibleTimeEnded(ended, this.panelTarget);
		},
	});
	public readonly generatedValue = this._ids.next('brn-accordion-item-');
	public readonly generatedTriggerId = this._ids.next('brn-accordion-trigger-');
	public readonly generatedContentId = this._ids.next('brn-accordion-content-');

	public readonly value = input<unknown>(undefined);
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly isOpened = input<boolean, unknown>(false, { transform: booleanAttribute });

	public readonly openedChange = output<boolean>();
	public readonly stateChange = output<BrnAccordionDataState>();
	public readonly openedChangeDetails = output<BrnAccordionItemChangeDetails>();

	public readonly panelTarget: BrnCollapsibleRunTarget = {
		injector: inject(Injector),
		destroyRef: this._destroyRef,
		time: this._time,
		panel: () => {
			const state = untracked(() => this.panel());
			return state.kind !== 'destroyed' && state.panel.kind === 'attached' ? state.panel.panel : null;
		},
		send: (event) => {
			const forwarded = brnAccordionPanelEventOf<BrnAccordionParts>(event);
			if (forwarded !== null) this.accordion.send({ type: 'panel-event', item: this, event: forwarded });
		},
		announce: (details) => {
			this.openedChangeDetails.emit({
				opened: details.expanded,
				reason: details.reason,
				event: details.event,
				cancel: details.cancel,
			});
		},
		emit: (expanded) => {
			this.openedChange.emit(expanded);
			this.stateChange.emit(expanded ? 'open' : 'closed');
		},
	};

	public readonly panel = computed(
		() => brnAccordionPanelOf(this.accordion.machine(), this) ?? BRN_ACCORDION_CLOSED_PANEL,
	);
	public readonly isOpen = computed(() => brnAccordionItemOpen(this.accordion.machine(), this));
	public readonly state = computed<BrnAccordionDataState>(() => (this.isOpen() ? 'open' : 'closed'));
	public readonly index = computed(() => brnAccordionIndexOf(this.accordion.machine(), this));
	public readonly isDisabled = computed(() => this.disabled() || this.accordion.disabled());
	public readonly isLocked = computed(() =>
		brnAccordionItemLocked(this.accordion.machine(), this, this.accordion.context()),
	);
	public readonly triggerId = computed(() =>
		brnAccordionTriggerId(this.accordion.machine(), this, this.generatedTriggerId),
	);
	public readonly startingStyle = computed(() => brnCollapsibleStartingStyle(this.panel()));
	public readonly endingStyle = computed(() => brnCollapsibleEndingStyle(this.panel()));

	constructor() {
		this._destroyRef.onDestroy(() => {
			this.accordion.send({ type: 'item-detached', item: this });
		});
	}

	ngOnInit(): void {
		this.accordion.send({
			type: 'item-attached',
			item: this,
			value: this._value(),
			disabled: this.disabled(),
			opened: this.isOpened(),
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnAccordionItem>): void {
		const inputs = [changes.value, changes.disabled];
		if (inputs.some((change) => change !== undefined && !change.firstChange)) {
			this.accordion.send({
				type: 'item-input-changed',
				item: this,
				value: this._value(),
				disabled: this.disabled(),
			});
		}
		if (changes.isOpened !== undefined && !changes.isOpened.firstChange) {
			this.accordion.send({ type: 'item-opened-input-changed', item: this, opened: this.isOpened() });
		}
	}

	public open(): void {
		this.accordion.send({ type: 'item-open-requested', item: this, open: true });
	}

	public close(): void {
		this.accordion.send({ type: 'item-open-requested', item: this, open: false });
	}

	private _value(): unknown {
		return this.value() ?? this.generatedValue;
	}
}
