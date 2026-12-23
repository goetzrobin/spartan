import { buttonVariants } from '@spartan-ng/helm/button-next';
import { hlm } from '@spartan-ng/helm/utils';
import type { HlmCalendarCaptionLayout, HlmCalendarNavLayout } from './hlm-calendar.token';

export const HLM_CALENDAR_ROOT_CLASS =
	'spartan-calendar group/calendar bg-background in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent';

const CELL_CLASS =
	'group/day data-hidden:invisible data-outside:text-muted-foreground data-outside:aria-selected:text-muted-foreground data-disabled:text-muted-foreground data-range-end:bg-muted data-range-end:after:bg-muted data-range-start:bg-muted data-range-start:after:bg-muted data-today:bg-muted data-today:text-foreground relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none data-disabled:opacity-50 data-range-end:relative data-range-end:isolate data-range-end:z-0 data-range-end:rounded-e-(--cell-radius) data-range-end:after:absolute data-range-end:after:inset-y-0 data-range-end:after:start-0 data-range-end:after:w-4 data-range-middle:rounded-none data-range-start:relative data-range-start:isolate data-range-start:z-0 data-range-start:rounded-s-(--cell-radius) data-range-start:after:absolute data-range-start:after:inset-y-0 data-range-start:after:end-0 data-range-start:after:w-4 data-today:rounded-(--cell-radius) data-today:data-[selected]:rounded-none';

export const HLM_CALENDAR_CELL_CLASS = `${CELL_CLASS} [&:first-child[aria-selected=true]_button]:rounded-s-(--cell-radius) [&:last-child[aria-selected=true]_button]:rounded-e-(--cell-radius)`;

export const HLM_CALENDAR_CELL_AFTER_WEEK_NUMBER_CLASS = `${CELL_CLASS} [&:nth-child(2)[aria-selected=true]_button]:rounded-s-(--cell-radius) [&:last-child[aria-selected=true]_button]:rounded-e-(--cell-radius)`;

export const HLM_CALENDAR_WEEK_NUMBER_HEADER_CLASS = 'w-(--cell-size) select-none';
export const HLM_CALENDAR_WEEK_NUMBER_CLASS = 'text-muted-foreground text-[0.8rem] select-none';
export const HLM_CALENDAR_WEEK_NUMBER_CONTENT_CLASS = 'flex size-(--cell-size) items-center justify-center text-center';

const DAY_CLASS =
	'data-range-end:bg-primary data-range-end:text-primary-foreground data-range-middle:bg-muted data-range-middle:text-foreground data-range-start:bg-primary data-range-start:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground group-data-focused/day:border-ring group-data-focused/day:ring-ring/50 dark:hover:text-foreground relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal group-data-focused/day:relative group-data-focused/day:z-10 group-data-focused/day:ring-[3px] data-range-end:rounded-(--cell-radius) data-range-end:rounded-e-(--cell-radius) data-range-middle:rounded-none data-range-start:rounded-(--cell-radius) data-range-start:rounded-s-(--cell-radius) [&>span]:text-xs [&>span]:opacity-70';

const VIEW_CELL_CLASS =
	'data-today:bg-muted data-selected:bg-primary data-selected:text-primary-foreground data-selected:hover:bg-primary data-selected:hover:text-primary-foreground h-(--cell-size) data-disabled:pointer-events-none data-disabled:opacity-50';

export const HLM_CALENDAR_DAY_BUTTON_CLASS = hlm(buttonVariants({ variant: 'ghost', size: 'icon' }), DAY_CLASS);

export const HLM_CALENDAR_VIEW_CELL_BUTTON_CLASS = hlm(buttonVariants({ variant: 'ghost' }), VIEW_CELL_CLASS);

const NAV_BUTTON_CLASS = hlm(
	buttonVariants({ variant: 'ghost' }),
	'size-(--cell-size) p-0 select-none aria-disabled:opacity-50',
);
const NAV_CLASS = 'absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1';
const MONTH_CLASS = 'flex w-full flex-col gap-4';

export const HLM_CALENDAR_VIEW_TRIGGER_CLASS = hlm(
	buttonVariants({ variant: 'ghost' }),
	'h-(--cell-size) py-0 select-none aria-disabled:opacity-50',
);

const MOTION_CLASS =
	'data-motion:duration-300 data-motion:ease-in-out data-motion:fill-mode-forwards motion-reduce:data-motion:animate-none data-[motion^=enter]:animate-in data-[motion^=exit]:animate-out';

export const HLM_CALENDAR_CAPTION_MOTION_CLASS = `${MOTION_CLASS} data-[motion^=enter]:fade-in data-[motion^=exit]:fade-out`;
export const HLM_CALENDAR_WEEKS_CLASS = `${MOTION_CLASS} data-[motion=enter-after]:slide-in-from-end data-[motion=enter-before]:slide-in-from-start data-[motion=exit-after]:slide-out-to-end data-[motion=exit-before]:slide-out-to-start`;

export const HLM_CALENDAR_UI_CLASSES = {
	weeks: HLM_CALENDAR_WEEKS_CLASS,
	day: HLM_CALENDAR_DAY_BUTTON_CLASS,
	viewCell: HLM_CALENDAR_VIEW_CELL_BUTTON_CLASS,
	viewTrigger: HLM_CALENDAR_VIEW_TRIGGER_CLASS,
	weekNumberHeader: HLM_CALENDAR_WEEK_NUMBER_HEADER_CLASS,
	weekNumber: HLM_CALENDAR_WEEK_NUMBER_CLASS,
	weekNumberContent: HLM_CALENDAR_WEEK_NUMBER_CONTENT_CLASS,
} as const;

export function hlmCalendarCaptionClass(layout: HlmCalendarCaptionLayout): string {
	return hlm(
		'font-medium select-none',
		layout === 'label'
			? 'text-sm'
			: 'spartan-calendar-caption-label [&>ng-icon]:text-muted-foreground flex items-center gap-1 rounded-(--cell-radius) text-sm [&>ng-icon]:text-[length:--spacing(3.5)]',
	);
}

const CAPTION_ROW_CLASS = `flex h-(--cell-size) w-full items-center justify-center px-(--cell-size) ${HLM_CALENDAR_CAPTION_MOTION_CLASS}`;

/** The style of a month button during a slide: over the months, and pressable inside the nav, which lets presses through. */
export function hlmCalendarRaised(layout: HlmCalendarNavLayout | undefined): string {
	return layout === 'around' ? 'z-index: 1' : 'z-index: 1; pointer-events: auto';
}

export interface HlmCalendarLayoutClasses {
	readonly previous: string;
	readonly next: string;
	readonly nav: string;
	readonly month: string;
	readonly caption: string;
}

export const HLM_CALENDAR_LAYOUT_CLASSES: Record<HlmCalendarNavLayout | 'before', HlmCalendarLayoutClasses> = {
	before: {
		previous: NAV_BUTTON_CLASS,
		next: NAV_BUTTON_CLASS,
		nav: NAV_CLASS,
		month: MONTH_CLASS,
		caption: CAPTION_ROW_CLASS,
	},
	around: {
		previous: hlm(NAV_BUTTON_CLASS, 'absolute start-0 top-0'),
		next: hlm(NAV_BUTTON_CLASS, 'absolute end-0 top-0'),
		nav: NAV_CLASS,
		month: hlm(MONTH_CLASS, 'relative'),
		caption: CAPTION_ROW_CLASS,
	},
	after: {
		previous: NAV_BUTTON_CLASS,
		next: NAV_BUTTON_CLASS,
		nav: 'absolute end-0 top-0 flex items-center gap-1',
		month: hlm(MONTH_CLASS, 'relative'),
		caption: hlm(CAPTION_ROW_CLASS, 'justify-start ps-2 pe-[calc(var(--cell-size)*2)]'),
	},
};
