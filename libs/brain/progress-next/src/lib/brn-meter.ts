import { computed, Directive, forwardRef, inject, input, numberAttribute } from '@angular/core';
import { BrnIds, brnProgram } from '@spartan-ng/brain/core';
import { BRN_METER, type BrnMeterRef } from './brn-meter-token';
import { brnFormatRangeText, type BrnLocale, injectBrnProgressRenderPlatform } from './brn-progress-format';
import {
	BRN_PROGRESS_UNLABELLED,
	brnLabelledBy,
	type BrnProgressLabelCommand,
	type BrnProgressLabelEvent,
	type BrnProgressLabelState,
	nextBrnProgressLabelState,
} from './model/brn-progress-label-model';
import { brnFormatLocaleOf } from './model/brn-progress-locale';
import { brnMeterOf } from './model/brn-progress-model';
import { BRN_RANGE_DEFAULT_MAX, BRN_RANGE_DEFAULT_MIN, brnIndicatorStyle } from './model/brn-progress-range';
import {
	type BrnAriaValueTextFn,
	brnMeterAriaValueText,
	type BrnRangeNumberFormat,
	brnRangeTextOf,
	type BrnValueLabelFn,
	brnValueTextSourceOf,
} from './model/brn-progress-text';

export type BrnMeterAriaValueTextFn = BrnAriaValueTextFn<number>;

@Directive({
	selector: 'brn-meter, [brnMeter]',
	exportAs: 'brnMeter',
	providers: [{ provide: BRN_METER, useExisting: forwardRef(() => BrnMeter) }],
	host: {
		role: 'meter',
		'[id]': 'meterId()',
		'[attr.aria-valuemin]': 'min()',
		'[attr.aria-valuemax]': 'max()',
		'[attr.aria-valuenow]': 'valueNow()',
		'[attr.aria-valuetext]': 'spokenValue()',
		'[attr.aria-labelledby]': 'labelledBy()',
	},
})
export class BrnMeter implements BrnMeterRef {
	private readonly _platform = injectBrnProgressRenderPlatform();
	private readonly _generatedId = inject(BrnIds).next('brn-meter-');
	private readonly _labels = brnProgram<BrnProgressLabelState, BrnProgressLabelEvent, BrnProgressLabelCommand, null>({
		initial: BRN_PROGRESS_UNLABELLED,
		update: nextBrnProgressLabelState,
		run: () => undefined,
	});

	public readonly id = input<string | null>(null);
	public readonly value = input<number, unknown>(BRN_RANGE_DEFAULT_MIN, { transform: numberAttribute });
	public readonly min = input<number, unknown>(BRN_RANGE_DEFAULT_MIN, { transform: numberAttribute });
	public readonly max = input<number, unknown>(BRN_RANGE_DEFAULT_MAX, { transform: numberAttribute });
	public readonly format = input<BrnRangeNumberFormat | null>(null);
	public readonly locale = input<BrnLocale | null>(null);
	public readonly getAriaValueText = input<BrnMeterAriaValueTextFn | null>(null);
	public readonly getValueLabel = input<BrnValueLabelFn | null>(null);
	public readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
	public readonly ariaValuetext = input<string | null>(null, { alias: 'aria-valuetext' });

	private readonly _range = computed(() => brnMeterOf({ value: this.value(), min: this.min(), max: this.max() }));

	public readonly meterId = computed(() => this.id() ?? this._generatedId);
	public readonly valueNow = computed(() => this._range().value);
	public readonly percentage = computed(() => this._range().percentage);
	public readonly indicatorStyle = computed(() => brnIndicatorStyle(this._range()));
	public readonly formattedValue = computed(() =>
		brnFormatRangeText(brnRangeTextOf(this._range(), this.format()), brnFormatLocaleOf(this.locale(), this._platform)),
	);
	public readonly spokenValue = computed(() =>
		brnMeterAriaValueText({
			range: this._range(),
			formatted: this.formattedValue(),
			value: this.value(),
			min: this.min(),
			max: this.max(),
			source: brnValueTextSourceOf({
				explicit: this.ariaValuetext(),
				getAriaValueText: this.getAriaValueText(),
				getValueLabel: this.getValueLabel(),
			}),
		}),
	);
	public readonly labelledBy = computed(() => brnLabelledBy(this._labels.state(), this.ariaLabelledby()));

	public send(event: BrnProgressLabelEvent): void {
		this._labels.send(event);
	}
}
