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
	output,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import {
	brnBooleanOrTrue,
	brnOptionalBoolean,
	type BrnOrientation,
	brnOwnEvent,
	brnProgram,
} from '@spartan-ng/brain/core';
import { brnAccordionInDocumentOrder } from './brn-accordion-dom';
import { type BrnAccordionRunTarget, brnRunAccordionCommand } from './brn-accordion-runner';
import {
	BRN_ACCORDION_PANELS,
	BRN_ACCORDION_REVEAL_DECISION_DELAY,
	type BrnAccordionChangeDetails,
	type BrnAccordionDataState,
	type BrnAccordionEffect,
	type BrnAccordionMachine,
	type BrnAccordionMessage,
	type BrnAccordionOutcome,
	provideBrnAccordion,
} from './brn-accordion-token';
import { brnAccordionAnyOpen, brnAccordionValueOf } from './model/brn-accordion-derived';
import {
	type BrnAccordionContext,
	type BrnAccordionValue,
	brnInitialAccordionState,
} from './model/brn-accordion-model';
import { nextBrnAccordionState } from './model/brn-accordion-steps';

const NO_VALUE: BrnAccordionValue = [];

@Directive({
	selector: '[brnAccordion],brn-accordion',
	exportAs: 'brnAccordion',
	providers: [provideBrnAccordion(BrnAccordion)],
	host: {
		'[attr.data-orientation]': 'orientation()',
		'[attr.data-disabled]': 'disabled() ? "" : null',
	},
})
export class BrnAccordion implements OnChanges, OnInit {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _destroyRef = inject(DestroyRef);

	public readonly multiple = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly orientation = input<BrnOrientation>('vertical');
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly collapsible = input<boolean, unknown>(true, { transform: brnBooleanOrTrue });
	public readonly arrowKeyNavigation = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly value = input<BrnAccordionValue | undefined>(undefined);
	public readonly defaultValue = input<BrnAccordionValue>(NO_VALUE);
	public readonly hiddenUntilFound = input<boolean, unknown>(false, { transform: booleanAttribute });
	public readonly keepMounted = input<boolean | undefined, unknown>(undefined, { transform: brnOptionalBoolean });

	public readonly valueChange = output<BrnAccordionValue>();
	public readonly valueChangeDetails = output<BrnAccordionChangeDetails>();

	private readonly _target: BrnAccordionRunTarget = {
		send: (event) => {
			this._program.send(event);
		},
		announce: (details) => {
			this.valueChangeDetails.emit(details);
		},
		emit: (value) => {
			this.valueChange.emit(value);
		},
	};

	private readonly _program = brnProgram<BrnAccordionMachine, BrnAccordionMessage, BrnAccordionEffect, null>({
		initial: brnInitialAccordionState(),
		update: (state, event) => ({
			...nextBrnAccordionState(
				state,
				event,
				untracked(() => this.context()),
				BRN_ACCORDION_PANELS,
			),
			result: null,
		}),
		run: (command) => {
			brnRunAccordionCommand(command, this._target);
		},
	});
	public readonly machine = this._program.state;
	public readonly send: (event: BrnAccordionMessage) => BrnAccordionOutcome = this._program.send;

	public readonly context = computed<BrnAccordionContext>(() => ({
		multiple: this.multiple(),
		collapsible: this.collapsible(),
		disabled: this.disabled(),
		controlled: this.value() !== undefined,
		revealDecisionDelay: BRN_ACCORDION_REVEAL_DECISION_DELAY,
		arrowKeyNavigation: this.arrowKeyNavigation(),
		orientation: this.orientation(),
	}));
	public readonly openValue = computed(() => brnAccordionValueOf(this.machine()));
	public readonly state = computed<BrnAccordionDataState>(() =>
		brnAccordionAnyOpen(this.machine()) ? 'open' : 'closed',
	);

	constructor() {
		this._destroyRef.onDestroy(() => this._program.send({ type: 'destroyed' }));
		afterNextRender(() => {
			this._order();
			const observer = new MutationObserver(() => {
				this._order();
			});
			observer.observe(this._element, { childList: true, subtree: true });
			this._destroyRef.onDestroy(() => {
				observer.disconnect();
			});
		});
	}

	ngOnInit(): void {
		this._program.send({
			type: 'initialized',
			value: this.value() ?? this.defaultValue(),
			hiddenUntilFound: this.hiddenUntilFound(),
			keepMounted: this.keepMounted() ?? null,
		});
	}

	ngOnChanges(changes: SimpleChanges<BrnAccordion>): void {
		try {
			if (changes.value !== undefined && !changes.value.firstChange) {
				this._program.send({ type: 'value-input-changed', value: this.value() });
			}
		} finally {
			this._defaultsChanged(changes);
		}
	}

	private _defaultsChanged(changes: SimpleChanges<BrnAccordion>): void {
		const defaults = [changes.hiddenUntilFound, changes.keepMounted];
		if (defaults.some((change) => change !== undefined && !change.firstChange)) {
			this._program.send({
				type: 'defaults-input-changed',
				hiddenUntilFound: this.hiddenUntilFound(),
				keepMounted: this.keepMounted() ?? null,
			});
		}
	}

	public openAll(): void {
		this._program.send({ type: 'all-open-requested', open: true, source: brnOwnEvent() });
	}

	public closeAll(): void {
		this._program.send({ type: 'all-open-requested', open: false, source: brnOwnEvent() });
	}

	private _order(): void {
		const state = untracked(() => this.machine());
		if (state.kind === 'destroyed' || state.entries.length === 0) return;
		this._program.send({
			type: 'items-ordered',
			items: brnAccordionInDocumentOrder(state.entries.map((entry) => entry.item)),
		});
	}
}
