import { ChangeDetectionStrategy, Component, Directive, inject, input } from '@angular/core';
import {
	BrnDatePickerCalendar,
	BrnDatePickerClear,
	BrnDatePickerInput,
	BrnDatePickerInputGroup,
	BrnDatePickerTrigger,
	BrnDatePickerValue,
} from '@spartan-ng/brain/date-picker-next';
import { buttonVariants } from '@spartan-ng/helm/button';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'button[hlmDatePickerTrigger]',
	exportAs: 'hlmDatePickerTrigger',
	hostDirectives: [
		{
			directive: BrnDatePickerTrigger,
			inputs: ['id', 'disabled', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-invalid'],
		},
	],
	host: { 'data-slot': 'date-picker-trigger' },
})
export class HlmDatePickerTrigger {
	constructor() {
		const grouped = inject(BrnDatePickerInputGroup, { optional: true }) !== null;
		classes(() => (grouped ? '' : 'spartan-date-picker-trigger'));
	}
}

@Component({
	selector: 'hlm-date-picker-value',
	exportAs: 'hlmDatePickerValue',
	imports: [BrnDatePickerValue],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'date-picker-value' },
	template: `
		<brn-date-picker-value [placeholder]="placeholder()" />
	`,
})
export class HlmDatePickerValue {
	/** Shown while there is no date. */
	public readonly placeholder = input<string>('');

	constructor() {
		classes(() => 'truncate');
	}
}

@Directive({
	selector: '[hlmDatePickerInputGroup],hlm-date-picker-input-group',
	exportAs: 'hlmDatePickerInputGroup',
	hostDirectives: [BrnDatePickerInputGroup],
	host: { 'data-slot': 'input-group' },
})
export class HlmDatePickerInputGroup {
	constructor() {
		classes(() => 'group/input-group spartan-input-group relative flex w-full min-w-0 items-center outline-none');
	}
}

@Directive({
	selector: 'input[hlmDatePickerInput]',
	exportAs: 'hlmDatePickerInput',
	hostDirectives: [
		{
			directive: BrnDatePickerInput,
			inputs: ['id', 'disabled', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-invalid'],
		},
	],
	host: { '[attr.data-slot]': '_grouped ? "input-group-control" : "input"' },
})
export class HlmDatePickerInput {
	protected readonly _grouped = inject(BrnDatePickerInputGroup, { optional: true }) !== null;

	constructor() {
		classes(() => [
			'spartan-input placeholder:text-muted-foreground w-full min-w-0 outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
			this._grouped ? 'spartan-input-group-input flex-1' : '',
		]);
	}
}

@Directive({
	selector: 'button[hlmDatePickerClear]',
	exportAs: 'hlmDatePickerClear',
	hostDirectives: [{ directive: BrnDatePickerClear, inputs: ['disabled', 'tabindex'] }],
	host: { 'data-slot': 'date-picker-clear' },
})
export class HlmDatePickerClear {
	constructor() {
		classes(() => '[&[hidden]]:hidden');
		classes(() => [
			buttonVariants({ variant: 'ghost' }),
			'spartan-input-group-button flex items-center shadow-none',
			'spartan-input-group-button-size-icon-xs',
		]);
	}
}

@Directive({
	selector: '[hlmDatePickerCalendar]',
	exportAs: 'hlmDatePickerCalendar',
	hostDirectives: [BrnDatePickerCalendar],
})
export class HlmDatePickerCalendar {}
