import { isPlatformBrowser } from '@angular/common';
import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	Injector,
	input,
	type OnChanges,
	PLATFORM_ID,
	type SimpleChanges,
	untracked,
} from '@angular/core';
import { type BrnDecision, brnProgram } from '@spartan-ng/brain/core';
import {
	BRN_CALENDAR_MOTION_PART_MARK,
	type BrnCalendarMotionPart,
	brnRunCalendarMotion,
} from './brn-calendar-motion-runner';
import { BRN_CALENDAR, type BrnCalendarRef } from './brn-calendar-token';
import { brnCalendarCompareMonths } from './model/brn-calendar-dates';
import {
	BRN_CALENDAR_STILL,
	brnCalendarCalm,
	brnCalendarEnterMark,
	type BrnCalendarMotionCommand,
	type BrnCalendarMotionEvent,
	type BrnCalendarMotionState,
	nextBrnCalendarMotion,
} from './model/brn-calendar-motion-model';

@Directive({
	selector: '[brnCalendarMonth]',
	exportAs: 'brnCalendarMonth',
	host: {
		'[attr.data-animated-month]': 'animate() ? "" : null',
		'[style.position]': 'motion() === null ? null : "relative"',
		'[style.overflow]': 'motion() === null ? null : "hidden"',
	},
})
export class BrnCalendarMonth<D> implements OnChanges {
	public readonly month = input.required<D>({ alias: 'brnCalendarMonth' });
	public readonly animate = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _calendar = inject(BRN_CALENDAR) as BrnCalendarRef<D>;
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _injector = inject(Injector);
	private readonly _browser = isPlatformBrowser(inject(PLATFORM_ID));
	private readonly _program = brnProgram<
		BrnCalendarMotionState,
		BrnCalendarMotionEvent,
		BrnCalendarMotionCommand,
		BrnDecision
	>({
		initial: BRN_CALENDAR_STILL,
		update: (state, event) =>
			nextBrnCalendarMotion(state, event, {
				animate: this._browser && untracked(this.animate),
				calm: brnCalendarCalm(untracked(this._calendar.state), untracked(this._calendar.context).month !== null),
			}),
		run: (command) => {
			brnRunCalendarMotion(command, {
				month: this._element,
				afterRender: (callback) => {
					afterNextRender(callback, { injector: this._injector });
				},
				ended: () => this._program.send({ type: 'no-motion-left' }),
			});
		},
	});

	public readonly state = this._program.state;
	public readonly motion = computed(() => brnCalendarEnterMark(this.state()));

	constructor() {
		inject(DestroyRef).onDestroy(this._program.dispose);
	}

	ngOnChanges({ month }: SimpleChanges<BrnCalendarMonth<D>>): void {
		if (month === undefined || month.firstChange) return;
		const { dates } = untracked(this._calendar.context);
		const order = brnCalendarCompareMonths(dates, month.currentValue, month.previousValue);
		if (order === 0) return;
		this._program.send({ type: 'month-replaced', direction: order > 0 ? 'after' : 'before' });
	}
}

@Directive({
	selector: '[brnCalendarMotionPart]',
	host: {
		[`[attr.${BRN_CALENDAR_MOTION_PART_MARK}]`]: '_month?.animate() ? part() : null',
		'[attr.data-motion]': 'part() === "weekdays" ? null : (_month?.motion() ?? null)',
	},
})
export class BrnCalendarMotionPartMark {
	public readonly part = input.required<BrnCalendarMotionPart>({ alias: 'brnCalendarMotionPart' });
	protected readonly _month = inject(BrnCalendarMonth, { optional: true });
}
