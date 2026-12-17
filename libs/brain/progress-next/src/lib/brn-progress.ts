import { computed, Directive, forwardRef, inject, input, numberAttribute } from '@angular/core';
import { BrnIds, brnOptional, brnProgram } from '@spartan-ng/brain/core';
import {
	brnFormatRangeText,
	type BrnLocale,
	brnOptionalNumber,
	injectBrnProgressRenderPlatform,
} from './brn-progress-format';
import { BRN_PROGRESS, type BrnProgressRef } from './brn-progress-token';
import {
	BRN_PROGRESS_UNLABELLED,
	brnLabelledBy,
	type BrnProgressLabelCommand,
	type BrnProgressLabelEvent,
	type BrnProgressLabelState,
	nextBrnProgressLabelState,
} from './model/brn-progress-label-model';
import { brnFormatLocaleOf } from './model/brn-progress-locale';
import {
	brnProgressAttributes,
	brnProgressLegacyState,
	brnProgressOf,
	brnProgressRange,
} from './model/brn-progress-model';
import { BRN_RANGE_DEFAULT_MAX, BRN_RANGE_DEFAULT_MIN, brnIndicatorStyle } from './model/brn-progress-range';
import {
	type BrnAriaValueTextFn,
	brnProgressAriaValueText,
	type BrnRangeNumberFormat,
	brnRangeTextOf,
	type BrnValueLabelFn,
	brnValueTextSourceOf,
} from './model/brn-progress-text';

export type BrnProgressLabelFn = BrnValueLabelFn;
export type BrnProgressAriaValueTextFn = BrnAriaValueTextFn<number | null>;

@Directive({
	selector: 'brn-progress, [brnProgress]',
	exportAs: 'brnProgress',
	providers: [{ provide: BRN_PROGRESS, useExisting: forwardRef(() => BrnProgress) }],
	host: {
		role: 'progressbar',
		'[id]': 'progressId()',
		'[attr.aria-valuemin]': 'min()',
		'[attr.aria-valuemax]': 'max()',
		'[attr.aria-valuenow]': 'valueNow()',
		'[attr.aria-valuetext]': 'spokenValue()',
		'[attr.aria-labelledby]': 'labelledBy()',
		'[attr.data-indeterminate]': 'attributes().indeterminate',
		'[attr.data-progressing]': 'attributes().progressing',
		'[attr.data-complete]': 'attributes().complete',
		'[attr.data-value]': 'valueNow()',
		'[attr.data-max]': 'max()',
	},
})
export class BrnProgress implements BrnProgressRef {
	private readonly _platform = injectBrnProgressRenderPlatform();
	private readonly _generatedId = inject(BrnIds).next('brn-progress-');
	private readonly _labels = brnProgram<BrnProgressLabelState, BrnProgressLabelEvent, BrnProgressLabelCommand, null>({
		initial: BRN_PROGRESS_UNLABELLED,
		update: nextBrnProgressLabelState,
		run: () => undefined,
	});

	public readonly id = input<string | undefined, string | null | undefined>(undefined, { transform: brnOptional });
	public readonly value = input<number | null, unknown>(null, { transform: brnOptionalNumber });
	public readonly min = input<number, unknown>(BRN_RANGE_DEFAULT_MIN, { transform: numberAttribute });
	public readonly max = input<number, unknown>(BRN_RANGE_DEFAULT_MAX, { transform: numberAttribute });
	public readonly format = input<BrnRangeNumberFormat | undefined, BrnRangeNumberFormat | null | undefined>(undefined, {
		transform: brnOptional,
	});
	public readonly locale = input<BrnLocale | undefined, BrnLocale | null | undefined>(undefined, {
		transform: brnOptional,
	});
	public readonly getAriaValueText = input<
		BrnProgressAriaValueTextFn | undefined,
		BrnProgressAriaValueTextFn | null | undefined
	>(undefined, { transform: brnOptional });
	public readonly getValueLabel = input<BrnProgressLabelFn | undefined, BrnProgressLabelFn | null | undefined>(
		undefined,
		{ transform: brnOptional },
	);
	public readonly ariaLabelledby = input<string | undefined, string | null | undefined>(undefined, {
		alias: 'aria-labelledby',
		transform: brnOptional,
	});
	public readonly ariaValuetext = input<string | undefined, string | null | undefined>(undefined, {
		alias: 'aria-valuetext',
		transform: brnOptional,
	});

	private readonly _progress = computed(() => brnProgressOf({ value: this.value(), min: this.min(), max: this.max() }));
	private readonly _range = computed(() => brnProgressRange(this._progress()));

	public readonly progressId = computed(() => this.id() ?? this._generatedId);
	public readonly status = computed(() => this._progress().kind);
	public readonly attributes = computed(() => brnProgressAttributes(this._progress()));
	public readonly state = computed(() => brnProgressLegacyState(this._progress()));
	public readonly valueNow = computed(() => this._range()?.value ?? null);
	public readonly percentage = computed(() => this._range()?.percentage ?? null);
	public readonly indicatorStyle = computed(() => brnIndicatorStyle(this._range()));
	public readonly formattedValue = computed(() =>
		brnFormatRangeText(
			brnRangeTextOf(this._range(), this.format() ?? null),
			brnFormatLocaleOf(this.locale() ?? null, this._platform),
		),
	);
	public readonly spokenValue = computed(() =>
		brnProgressAriaValueText({
			state: this._progress(),
			formatted: this.formattedValue(),
			value: this.value(),
			min: this.min(),
			max: this.max(),
			source: brnValueTextSourceOf({
				explicit: this.ariaValuetext() ?? null,
				getAriaValueText: this.getAriaValueText() ?? null,
				getValueLabel: this.getValueLabel() ?? null,
			}),
		}),
	);
	public readonly labelledBy = computed(() => brnLabelledBy(this._labels.state(), this.ariaLabelledby() ?? null));

	public send(event: BrnProgressLabelEvent): void {
		this._labels.send(event);
	}
}
