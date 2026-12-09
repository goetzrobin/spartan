import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	forwardRef,
	inject,
	input,
	type OnChanges,
	type OnInit,
	type SimpleChanges,
} from '@angular/core';
import { BrnIds, brnProgram } from '@spartan-ng/brain/core';
import { BRN_FIELDSET, type BrnFieldsetRef } from './brn-field-token';
import {
	BRN_LABELABLE_EMPTY,
	type BrnLabelableEvent,
	brnLabelableLabelId,
	type BrnLabelableResult,
	type BrnLabelableState,
	nextBrnLabelableState,
} from './model/brn-labelable-model';

const LEGEND_ID_PREFIX = 'brn-fieldset-legend';

@Directive({
	selector: '[brnFieldset]',
	exportAs: 'brnFieldset',
	providers: [{ provide: BRN_FIELDSET, useExisting: forwardRef(() => BrnFieldset) }],
	host: {
		'[attr.aria-labelledby]': 'ariaLabelledby() ?? legendId()',
		'[disabled]': 'disabledInput()',
		'[attr.data-disabled]': 'disabled() ? "" : null',
	},
})
export class BrnFieldset implements BrnFieldsetRef {
	private readonly _parent = inject(BRN_FIELDSET, { optional: true, skipSelf: true });
	private readonly _legend = brnProgram<BrnLabelableState, BrnLabelableEvent, never, BrnLabelableResult>({
		initial: BRN_LABELABLE_EMPTY,
		update: nextBrnLabelableState,
		run: () => undefined,
	});

	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });

	public readonly disabled = computed(() => this.disabledInput() || (this._parent?.disabled() ?? false));
	public readonly legendId = computed(() => brnLabelableLabelId(this._legend.state()));

	public legendRegistered(id: string): void {
		this._legend.send({ type: 'label-registered', id });
	}

	public legendUnregistered(id: string): void {
		this._legend.send({ type: 'label-unregistered', id });
	}
}

@Directive({
	selector: '[brnFieldsetLegend]',
	exportAs: 'brnFieldsetLegend',
	host: {
		'[id]': 'legendId()',
		'[attr.data-disabled]': '_fieldset?.disabled() ? "" : null',
	},
})
export class BrnFieldsetLegend implements OnChanges, OnInit {
	protected readonly _fieldset = inject(BRN_FIELDSET, { optional: true });
	private readonly _generatedId = inject(BrnIds).next(LEGEND_ID_PREFIX);
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._fieldset?.legendUnregistered(this.legendId());
	});

	public readonly id = input<string | null>(null);
	public readonly legendId = computed(() => this.id() ?? this._generatedId);

	ngOnChanges(changes: SimpleChanges<BrnFieldsetLegend>): void {
		const id = changes.id;
		if (id === undefined || id.firstChange) return;
		this._fieldset?.legendUnregistered(id.previousValue ?? this._generatedId);
		this._fieldset?.legendRegistered(this.legendId());
	}

	ngOnInit(): void {
		this._fieldset?.legendRegistered(this.legendId());
	}
}
