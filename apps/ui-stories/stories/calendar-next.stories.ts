import { type BrnCalendarRoot } from '@spartan-ng/brain/calendar-next';
import { HlmCalendar, HlmCalendarImports } from '@spartan-ng/helm/calendar-next';
import { defineStories, type Story } from '../src/story';

export default defineStories<BrnCalendarRoot<Date>>({
	title: 'Calendar Next',
	component: HlmCalendar,
	imports: [HlmCalendarImports],
});

/** One day can be selected. */
export const Default: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Press a day, or Tab to the grid and use the arrow keys, Home, End, Page Up and Page Down, then Enter or Space.',
		expect:
			'One day is selected at a time; pressing it again clears it. The buttons at the top move one month back and forth.',
	},
	render: () => ({
		props: { today: new Date(2026, 5, 15), value: new Date(2026, 5, 18) },
		template: `
    <hlm-calendar id='single' class='rounded-lg border' [today]='today' [defaultValue]='value' />
    `,
	}),
};

/** Any number of days can be selected. */
export const Multiple: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Press several days, then press one of them again.',
		expect: 'Every pressed day is selected; pressing a selected day removes it.',
	},
	render: () => ({
		props: {
			today: new Date(2026, 5, 15),
			value: [new Date(2026, 5, 9), new Date(2026, 5, 11), new Date(2026, 5, 24)],
		},
		template: `
    <hlm-calendar id='multiple' class='rounded-lg border' mode='multiple' [today]='today' [defaultValue]='value' />
    `,
	}),
};

/** A range whose ends move with each press. */
export const RangeExtending: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Press a day after the range, a day inside it, then the first day of it.',
		expect: 'The end moves to the pressed day, first out and then in. A press on the first day leaves that day alone.',
	},
	render: () => ({
		props: { today: new Date(2026, 5, 15), value: { start: new Date(2026, 5, 8), end: new Date(2026, 5, 12) } },
		template: `
    <hlm-calendar id='range-extending' class='rounded-lg border' mode='range' [today]='today' [defaultValue]='value' />
    `,
	}),
};

/** A range over two months. */
export const Range: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Press a day to start a range and a second day to end it. Press a third day.',
		expect:
			'The days between the two ends are marked. With resetOnSelect, a press after a complete range starts a new one.',
	},
	render: () => ({
		props: { today: new Date(2026, 5, 15), value: { start: new Date(2026, 5, 22), end: new Date(2026, 6, 6) } },
		template: `
    <hlm-calendar id='range' class='rounded-lg border' mode='range' resetOnSelect [numberOfMonths]='2' [today]='today' [defaultValue]='value' />
    `,
	}),
};

/** The month and the year are chosen with selects. */
export const MonthAndYearSelection: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Choose another month and another year in the selects above the grid.',
		expect: 'The grid shows the chosen month. The focused day keeps its number where the month has it.',
	},
	render: () => ({
		props: { today: new Date(2026, 5, 15) },
		template: `
    <hlm-calendar id='selects' class='rounded-lg border' captionLayout='dropdown' [today]='today' />
    `,
	}),
};

/** Weekends, a closing day and days outside of the allowed span cannot be selected. dateDisabled takes data matchers next to functions. */
export const DisabledDates: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Press a Saturday, a Sunday or 25 June, and move across a weekend with the arrow keys. Go to the next month.',
		expect:
			'Weekends and 25 June are skipped by the keyboard and cannot be selected. Nothing after 10 July can be reached.',
	},
	render: () => ({
		props: {
			today: new Date(2026, 5, 15),
			min: new Date(2026, 4, 20),
			max: new Date(2026, 6, 10),
			closed: [{ dayOfWeek: [0, 6] }, (date: Date) => date.getMonth() === 5 && date.getDate() === 25],
		},
		template: `
    <hlm-calendar id='disabled-dates' class='rounded-lg border' [today]='today' [min]='min' [max]='max' [dateDisabled]='closed' />
    `,
	}),
};

/** Hidden days, days with a class of their own, and a calendar that ends at a first and a last month. */
export const Modifiers: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Look for 10 and 11 June, and move across them with the arrow keys. Read 8 and 9 June. Use the month buttons.',
		expect:
			'10 and 11 June are not there and the arrow keys step over them. 8 and 9 June are struck out. No day of May is shown, and the calendar never leaves June and July.',
	},
	render: () => ({
		props: {
			today: new Date(2026, 5, 15),
			start: new Date(2026, 5, 1),
			end: new Date(2026, 6, 1),
			hidden: (date: Date) => date.getMonth() === 5 && (date.getDate() === 10 || date.getDate() === 11),
			modifiers: { booked: (date: Date) => date.getMonth() === 5 && (date.getDate() === 8 || date.getDate() === 9) },
			classNames: { booked: '[&>button]:line-through' },
		},
		template: `
    <hlm-calendar id='modifiers' class='rounded-lg border' [today]='today' [startMonth]='start' [endMonth]='end' [dateHidden]='hidden' [modifiers]='modifiers' [modifiersClassNames]='classNames' />
    `,
	}),
};

/** A calendar in a right-to-left locale. */
export const RightToLeft: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Use the left and right arrow keys in the grid, and the two month buttons.',
		expect:
			'The week runs from right to left; the left arrow moves to the next day and the right arrow to the previous one.',
	},
	render: () => ({
		props: {
			today: new Date(2026, 5, 15),
			value: new Date(2026, 5, 18),
			labels: { todayLabel: 'اليوم', selectedLabel: 'محدد' },
		},
		template: `
    <div dir='rtl'>
      <hlm-calendar id='rtl' class='rounded-lg border' locale='ar-EG' [labels]='labels' weekdayFormat='narrow' [weekStartsOn]='6' [today]='today' [defaultValue]='value' />
    </div>
    `,
	}),
};

/** The month buttons around the caption, and both after it. */
export const NavLayout: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Look at where the two month buttons sit in each calendar, then press them.',
		expect:
			'In the first calendar the previous button is left of the month name and the next button right of it. In the second both buttons follow the month name. Neither covers the month name.',
	},
	render: () => ({
		props: { today: new Date(2026, 5, 15) },
		template: `
    <div class='flex flex-wrap items-start gap-6'>
      <hlm-calendar id='around' class='rounded-lg border' navLayout='around' [today]='today' />
      <hlm-calendar id='after' class='rounded-lg border' navLayout='after' [today]='today' />
    </div>
    `,
	}),
};

/** The old month slides out while the new one slides in. */
export const Animate: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Press the two month buttons, also twice in a row. Then click a day and press Page Down.',
		expect:
			'The weeks slide to the side of the button and the month name fades. The buttons stay in place and work during the slide. With the focus on a day, or with reduced motion, the month changes at once.',
	},
	render: () => ({
		props: { today: new Date(2026, 5, 15), around: { navLabel: 'Second calendar' } },
		template: `
    <div class='flex flex-wrap items-start gap-6'>
      <hlm-calendar id='animate' class='rounded-lg border' animate [numberOfMonths]='2' [today]='today' />
      <hlm-calendar id='animate-around' class='rounded-lg border' animate navLayout='around' [labels]='around' [today]='today' />
    </div>
    `,
	}),
};

/** The number of each week before its days, a calendar printed in another numbering system, and a range beside week numbers. */
export const WeekNumbers: Story<BrnCalendarRoot<Date>> = {
	notes: {
		try: 'Read the first column of the first calendar, then go to January. Read the numbers of the second calendar. Pick a range over two weeks in the third.',
		expect:
			'Each row starts with the number of its week: 23 to 27 in June 2026, and 01 for the week that holds the first of January. The second calendar prints its days, its week numbers and its year in Arabic-Indic digits. In the third, a range over two weeks is rounded at the first day of each row.',
	},
	render: () => ({
		props: { today: new Date(2026, 5, 15) },
		template: `
    <div class='flex flex-wrap items-start gap-6'>
      <hlm-calendar id='week-numbers' class='rounded-lg border' showWeekNumber [today]='today' />
      <hlm-calendar id='numerals' class='rounded-lg border' navLayout='around' showWeekNumber numerals='arab' [today]='today' />
      <hlm-calendar id='week-range' class='rounded-lg border' navLayout='around' mode='range' showWeekNumber [today]='today' />
    </div>
    `,
	}),
};
