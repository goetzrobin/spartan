import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnDatePicker, BrnDatePickerInputs } from '@spartan-ng/brain/date-picker-next';
import { provideHlmPopoverConfigLayer } from '@spartan-ng/helm/popover-next';
import { classes } from '@spartan-ng/helm/utils';
import { provideHlmDatePickerConfigLayer } from './hlm-date-picker.token';

@Component({
	selector: 'hlm-date-picker',
	exportAs: 'hlmDatePicker',
	imports: [BrnDatePickerInputs],
	providers: [provideHlmDatePickerConfigLayer(), provideHlmPopoverConfigLayer()],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [
		{
			directive: BrnDatePicker,
			inputs: [
				'timeZone',
				'mode',
				'minSelected',
				'maxSelected',
				'excludeDisabled',
				'displaySeparator',
				'editSeparator',
				'closeOnSelect',
				'openOnClick',
				'displayFormat',
				'editFormat',
				'parse',
				'min',
				'max',
				'startMonth',
				'endMonth',
				'dateDisabled',
				'dateHidden',
			],
		},
	],
	host: { 'data-slot': 'date-picker' },
	template: `
		<ng-content />
		<brn-date-picker-inputs />
	`,
})
export class HlmDatePicker<D> {
	public readonly picker = inject<BrnDatePicker<D>>(BrnDatePicker, { self: true });

	constructor() {
		classes(() => 'block');
	}
}
