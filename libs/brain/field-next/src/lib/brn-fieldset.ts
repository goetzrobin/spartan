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
import { BrnIds, brnOptional, brnProgram, type BrnUnset } from '@spartan-ng/brain/core';
import { BRN_FIELDSET, type BrnFieldsetRef, type BrnFieldWatcher } from './brn-field-token';
import { brnFieldWatchers } from './brn-field-watchers';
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
		'[attr.disabled]': 'disabledInput() ? "" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
	},
})
export class BrnFieldset implements BrnFieldsetRef, OnChanges {
	private readonly _parent = inject(BRN_FIELDSET, { optional: true, skipSelf: true });
	private readonly _watchers = brnFieldWatchers();
	private readonly _parentWatcher: BrnFieldWatcher = {
		disabledChanged: (disabled) => {
			this._watchers.inheritedChanged(disabled);
		},
	};
	protected readonly _teardown = inject(DestroyRef).onDestroy(() => {
		this._parent?.unwatch(this._parentWatcher);
	});
	private readonly _legend = brnProgram<BrnLabelableState, BrnLabelableEvent, never, BrnLabelableResult>({
		initial: BRN_LABELABLE_EMPTY,
		update: nextBrnLabelableState,
		run: () => undefined,
	});

	public readonly disabledInput = input<boolean, unknown>(false, { alias: 'disabled', transform: booleanAttribute });
	public readonly ariaLabelledby = input<string | undefined, BrnUnset<string>>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});

	public readonly disabled = this._watchers.disabled;
	public readonly legendId = computed(() => brnLabelableLabelId(this._legend.state()));

	constructor() {
		this._parent?.watch(this._parentWatcher);
	}

	ngOnChanges(changes: SimpleChanges<BrnFieldset>): void {
		if (changes.disabledInput !== undefined) this._watchers.ownChanged(this.disabledInput());
	}

	public watch(watcher: BrnFieldWatcher): void {
		this._watchers.join(watcher);
	}

	public unwatch(watcher: BrnFieldWatcher): void {
		this._watchers.leave(watcher);
	}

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

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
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
