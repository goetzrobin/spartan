import type { Provider } from '@angular/core';
import { type BrnConfigLayer, brnLayeredConfig } from '@spartan-ng/brain/core';
import { BRN_DATE_PICKER_SEPARATORS, type BrnDatePickerSeparators } from './brn-date-picker-selection';
import type { BrnDatePickerOutOfRange } from './model/brn-date-picker-text-model';

export interface BrnDatePickerConfig<D = unknown> {
	readonly closeOnSelect: boolean;
	readonly openOnClick: boolean;
	readonly outOfRange: BrnDatePickerOutOfRange;
	readonly displaySeparator: BrnDatePickerSeparators;
	readonly editSeparator: BrnDatePickerSeparators;
	displayFormat(date: D): string;
	editFormat(date: D): string;
	parse(text: string): D | null | undefined;
}

export type BrnDatePickerFormat<D> = BrnDatePickerConfig<D>['displayFormat'];
export type BrnDatePickerParse<D> = BrnDatePickerConfig<D>['parse'];

function dayText(date: unknown): string {
	return date instanceof Date ? date.toDateString() : String(date);
}

export const BRN_DATE_PICKER_DEFAULTS: BrnDatePickerConfig = {
	closeOnSelect: false,
	openOnClick: false,
	outOfRange: 'refuse',
	displaySeparator: BRN_DATE_PICKER_SEPARATORS,
	editSeparator: BRN_DATE_PICKER_SEPARATORS,
	displayFormat: dayText,
	editFormat: dayText,
	parse: (text) => new Date(text),
};

const datePickerConfig = brnLayeredConfig<BrnDatePickerConfig>('BrnDatePickerConfig', BRN_DATE_PICKER_DEFAULTS);

export function provideBrnDatePickerConfig<D>(config: Partial<BrnDatePickerConfig<D>>): Provider {
	return datePickerConfig.provide(config);
}

export function provideBrnDatePickerConfigLayer(layer: () => BrnConfigLayer<BrnDatePickerConfig>): Provider {
	return datePickerConfig.provideLayer(layer);
}

export function injectBrnDatePickerConfig<D>(): BrnDatePickerConfig<D> {
	return datePickerConfig.inject() as BrnDatePickerConfig<D>;
}
