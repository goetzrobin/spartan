import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCalendar, lucideChevronDown, lucideX } from '@ng-icons/lucide';
import { type BrnDatePicker } from '@spartan-ng/brain/date-picker-next';
import { HlmButtonImports } from '@spartan-ng/helm/button-next';
import { HlmCalendarImports } from '@spartan-ng/helm/calendar-next';
import { HlmDatePicker, HlmDatePickerImports } from '@spartan-ng/helm/date-picker-next';
import { HlmFieldImports } from '@spartan-ng/helm/field-next';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmPopoverImports } from '@spartan-ng/helm/popover-next';
import { defineStories, type Story } from '../src/story';

const two = (part: number): string => String(part).padStart(2, '0');
const editFormat = (date: Date): string => `${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()}`;
const parse = (text: string): Date | null => {
	const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
	return match === null ? null : new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
};
const today = new Date(2026, 5, 15);

export default defineStories<BrnDatePicker<Date>>({
	title: 'Date Picker Next',
	component: HlmDatePicker,
	imports: [
		HlmDatePickerImports,
		HlmPopoverImports,
		HlmCalendarImports,
		HlmFieldImports,
		HlmButtonImports,
		HlmInputGroupImports,
		NgIcon,
		ReactiveFormsModule,
	],
	providers: [provideIcons({ lucideCalendar, lucideChevronDown, lucideX })],
});

/** A button that opens a calendar. The popup stays open after a pick. */
export const Default: Story<BrnDatePicker<Date>> = {
	notes: {
		try: 'Press the button, pick a day, then press Escape.',
		expect: 'The button shows the picked day. The calendar stays open until Escape, and focus goes back to the button.',
	},
	render: () => ({
		props: { today },
		template: `
    <hlm-date-picker>
      <button hlmBtn variant='outline' hlmDatePickerTrigger id='date' class='w-56 justify-between font-normal'>
        <hlm-date-picker-value placeholder='Pick a date' />
        <ng-icon name='lucideChevronDown' />
      </button>
      <hlm-popover-content *hlmPopoverPortal class='w-auto p-0' aria-label='Choose a date'>
        <hlm-calendar hlmDatePickerCalendar [today]='today' />
      </hlm-popover-content>
    </hlm-date-picker>
    `,
	}),
};

/** A text field to type the date in, with a button that clears it and one that opens the calendar. */
export const Input: Story<BrnDatePicker<Date>> = {
	notes: {
		try: 'Type 15/06/2024 and press Enter, then Tab. Type something that is not a date and leave the field. Press the clear button.',
		expect:
			'Enter keeps the typed format and leaving the field shows the long one. A text that is not a date stays in the field and the date is empty. The clear button empties the field and focuses it.',
	},
	render: () => ({
		props: { today, editFormat, parse },
		template: `
    <hlm-date-picker class='w-72' [editFormat]='editFormat' [parse]='parse'>
      <hlm-date-picker-input-group>
        <input hlmDatePickerInput id='date-input' aria-label='Date' placeholder='dd/MM/yyyy' />
        <hlm-input-group-addon align='inline-end'>
          <button hlmInputGroupButton size='icon-xs' hlmDatePickerClear aria-label='Clear date'><ng-icon name='lucideX' /></button>
          <button hlmInputGroupButton size='icon-xs' hlmDatePickerTrigger aria-label='Open calendar'><ng-icon name='lucideCalendar' /></button>
        </hlm-input-group-addon>
      </hlm-date-picker-input-group>
      <hlm-popover-content *hlmPopoverPortal class='w-auto p-0' aria-label='Choose a date'>
        <hlm-calendar hlmDatePickerCalendar [today]='today' />
      </hlm-popover-content>
    </hlm-date-picker>
    `,
	}),
};

/** A date of birth: selects for the month and the year, and a popup that closes after a pick. */
export const DateOfBirth: Story<BrnDatePicker<Date>> = {
	notes: {
		try: 'Open the calendar, pick a year and a month in the selects, then pick a day.',
		expect: 'The selects do not close the popup. The pick of the day closes it and shows the date in the button.',
	},
	render: () => ({
		props: { today },
		template: `
    <hlm-date-picker closeOnSelect [max]='today'>
      <button hlmBtn variant='outline' hlmDatePickerTrigger id='birth' class='w-56 justify-between font-normal'>
        <hlm-date-picker-value placeholder='Date of birth' />
        <ng-icon name='lucideChevronDown' />
      </button>
      <hlm-popover-content *hlmPopoverPortal class='w-auto p-0' aria-label='Choose a date of birth'>
        <hlm-calendar hlmDatePickerCalendar captionLayout='dropdown' [today]='today' />
      </hlm-popover-content>
    </hlm-date-picker>
    `,
	}),
};

/** Several dates: each press adds a day or takes it back. */
export const Multiple: Story<BrnDatePicker<Date>> = {
	notes: {
		try: 'Pick three days, press one of them again, then press Escape.',
		expect: 'The button lists the picked days in the order of the presses, without the day that was pressed twice.',
	},
	render: () => ({
		props: { today },
		template: `
    <hlm-date-picker mode='multiple'>
      <button hlmBtn variant='outline' hlmDatePickerTrigger id='dates' class='w-80 justify-between font-normal'>
        <hlm-date-picker-value placeholder='Pick dates' />
        <ng-icon name='lucideChevronDown' />
      </button>
      <hlm-popover-content *hlmPopoverPortal class='w-auto p-0' aria-label='Choose dates'>
        <hlm-calendar hlmDatePickerCalendar [today]='today' />
      </hlm-popover-content>
    </hlm-date-picker>
    `,
	}),
};

/** Several dates in a text field, at most two, with a popup that closes at the second one. */
export const MultipleInput: Story<BrnDatePicker<Date>> = {
	notes: {
		try: 'Type 15/06/2026, 17/06/2026 and leave the field. Type a third date behind them. Pick two days in the calendar.',
		expect:
			'Two dates are taken. Three are refused: the text stays, marked invalid. The calendar closes at the second pick.',
	},
	render: () => ({
		props: { today, editFormat, parse },
		template: `
    <hlm-date-picker class='w-96' mode='multiple' maxSelected='2' closeOnSelect [editFormat]='editFormat' [parse]='parse'>
      <hlm-date-picker-input-group>
        <input hlmDatePickerInput id='dates-input' aria-label='Dates' placeholder='dd/MM/yyyy, dd/MM/yyyy' />
        <hlm-input-group-addon align='inline-end'>
          <button hlmInputGroupButton size='icon-xs' hlmDatePickerClear aria-label='Clear dates'><ng-icon name='lucideX' /></button>
          <button hlmInputGroupButton size='icon-xs' hlmDatePickerTrigger aria-label='Open calendar'><ng-icon name='lucideCalendar' /></button>
        </hlm-input-group-addon>
      </hlm-date-picker-input-group>
      <hlm-popover-content *hlmPopoverPortal class='w-auto p-0' aria-label='Choose dates'>
        <hlm-calendar hlmDatePickerCalendar [today]='today' />
      </hlm-popover-content>
    </hlm-date-picker>
    `,
	}),
};

/** A start and an end, picked in two months. */
export const Range: Story<BrnDatePicker<Date>> = {
	notes: {
		try: 'Press the button, pick a first day and then a later one.',
		expect: 'The button shows the first day twice, then the first and the last day. The days between them are marked.',
	},
	render: () => ({
		props: { today },
		template: `
    <hlm-date-picker mode='range'>
      <button hlmBtn variant='outline' hlmDatePickerTrigger id='stay' class='w-72 justify-between font-normal'>
        <hlm-date-picker-value placeholder='Pick a start and an end' />
        <ng-icon name='lucideCalendar' />
      </button>
      <hlm-popover-content *hlmPopoverPortal class='w-auto p-0' aria-label='Choose a start and an end'>
        <hlm-calendar hlmDatePickerCalendar [today]='today' numberOfMonths='2' />
      </hlm-popover-content>
    </hlm-date-picker>
    `,
	}),
};

/** A text field for a start and an end. Its popup closes when the end is picked. */
export const RangeInput: Story<BrnDatePicker<Date>> = {
	notes: {
		try: 'Type 20/06/2026 - 15/06/2026 and leave the field. Then pick two days in the calendar.',
		expect: 'The two ends are put in order. The calendar stays open at the first pick and closes at the second.',
	},
	render: () => ({
		props: { today, editFormat, parse },
		template: `
    <hlm-date-picker class='w-96' mode='range' closeOnSelect [editFormat]='editFormat' [parse]='parse'>
      <hlm-date-picker-input-group>
        <input hlmDatePickerInput id='stay-input' aria-label='Stay' placeholder='dd/MM/yyyy - dd/MM/yyyy' />
        <hlm-input-group-addon align='inline-end'>
          <button hlmInputGroupButton size='icon-xs' hlmDatePickerClear aria-label='Clear dates'><ng-icon name='lucideX' /></button>
          <button hlmInputGroupButton size='icon-xs' hlmDatePickerTrigger aria-label='Open calendar'><ng-icon name='lucideCalendar' /></button>
        </hlm-input-group-addon>
      </hlm-date-picker-input-group>
      <hlm-popover-content *hlmPopoverPortal class='w-auto p-0' aria-label='Choose a start and an end'>
        <hlm-calendar hlmDatePickerCalendar [today]='today' numberOfMonths='2' />
      </hlm-popover-content>
    </hlm-date-picker>
    `,
	}),
};

/** A text field whose popup closes after a pick. */
export const InputClosing: Story<BrnDatePicker<Date>> = {
	notes: {
		try: 'Press the down arrow in the field and pick a day.',
		expect: 'The popup closes and the field shows the picked day.',
	},
	render: () => ({
		props: { today, editFormat, parse },
		template: `
    <hlm-date-picker class='w-72' closeOnSelect [editFormat]='editFormat' [parse]='parse'>
      <hlm-date-picker-input-group>
        <input hlmDatePickerInput id='subscription' aria-label='Subscription date' placeholder='dd/MM/yyyy' />
        <hlm-input-group-addon align='inline-end'>
          <button hlmInputGroupButton size='icon-xs' hlmDatePickerTrigger aria-label='Open calendar'><ng-icon name='lucideCalendar' /></button>
        </hlm-input-group-addon>
      </hlm-date-picker-input-group>
      <hlm-popover-content *hlmPopoverPortal class='w-auto p-0' aria-label='Choose a date'>
        <hlm-calendar hlmDatePickerCalendar [today]='today' />
      </hlm-popover-content>
    </hlm-date-picker>
    `,
	}),
};

/** A required date in a field with a description and an error. */
export const InField: Story<BrnDatePicker<Date>> = {
	notes: {
		try: 'Press Save without a date, then pick one.',
		expect: 'The error shows and the button is marked as invalid. After the pick the error is gone.',
	},
	render: () => ({
		props: {
			today,
			form: new FormGroup({ date: new FormControl<Date | null>(null, { validators: [Validators.required] }) }),
		},
		template: `
    <form [formGroup]='form' class='w-72 space-y-3'>
      <div hlmField>
        <label hlmFieldLabel>Date</label>
        <hlm-date-picker formControlName='date'>
          <button hlmBtn variant='outline' hlmDatePickerTrigger class='w-full justify-between font-normal'>
            <hlm-date-picker-value placeholder='Pick a date' />
            <ng-icon name='lucideChevronDown' />
          </button>
          <hlm-popover-content *hlmPopoverPortal class='w-auto p-0' aria-label='Choose a date'>
            <hlm-calendar hlmDatePickerCalendar [today]='today' />
          </hlm-popover-content>
        </hlm-date-picker>
        <p hlmFieldDescription>The day the event takes place.</p>
        <hlm-field-error>Choose a date.</hlm-field-error>
      </div>
      <button hlmBtn type='submit'>Save</button>
    </form>
    `,
	}),
};
