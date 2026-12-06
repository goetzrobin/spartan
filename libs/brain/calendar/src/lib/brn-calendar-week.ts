import {
	ChangeDetectorRef,
	computed,
	Directive,
	effect,
	type EmbeddedViewRef,
	inject,
	type OnDestroy,
	TemplateRef,
	untracked,
	ViewContainerRef,
} from '@angular/core';
import { injectBrnCalendarMonth } from './brn-calendar-month';
import { injectBrnCalendar } from './brn-calendar.token';

@Directive({
	selector: '[brnCalendarWeek]',
	exportAs: 'brnCalendarWeek',
})
export class BrnCalendarWeek<T> implements OnDestroy {
	/** Access the calendar */
	private readonly _calendar = injectBrnCalendar<T>();

	/** Access the month this week belongs to, if rendering multiple months */
	private readonly _month = injectBrnCalendarMonth<T>();

	/** Access the view container ref */
	private readonly _viewContainerRef = inject(ViewContainerRef);

	/** Access the change detector */
	private readonly _changeDetector = inject(ChangeDetectorRef);

	/** Access the template ref */
	private readonly _templateRef = inject<TemplateRef<BrnWeekContext<T>>>(TemplateRef);

	// get the weeks to display.
	protected readonly _weeks = computed(() => {
		const days = this._month?.days() ?? this._calendar.days();
		const weeks = [];

		for (let i = 0; i < days.length; i += 7) {
			weeks.push(days.slice(i, i + 7));
		}

		return weeks;
	});

	/** Store the view refs */
	private _viewRefs: EmbeddedViewRef<BrnWeekContext<T>>[] = [];

	constructor() {
		// this should use `afterRenderEffect` but it's not available in the current version
		effect(() => {
			const weeks = this._weeks();
			untracked(() => {
				this._renderWeeks(weeks);
			});
		});
	}

	// Make sure the template checker knows the type of the context with which the
	// template of this directive will be rendered
	static ngTemplateContextGuard<T>(_: BrnCalendarWeek<T>, _ctx: unknown): _ctx is BrnWeekContext<T> {
		return true;
	}

	private _renderWeeks(weeks: T[][]): void {
		// Destroy all the views when the directive is destroyed
		for (const viewRef of this._viewRefs) {
			viewRef.destroy();
		}

		this._viewRefs = [];

		// Create a new view for each week
		for (const week of weeks) {
			const viewRef = this._viewContainerRef.createEmbeddedView(this._templateRef, {
				$implicit: week,
			});
			this._viewRefs.push(viewRef);
		}

		this._changeDetector.detectChanges();
	}

	ngOnDestroy(): void {
		// Destroy all the views when the directive is destroyed
		for (const viewRef of this._viewRefs) {
			viewRef.destroy();
		}
	}
}

interface BrnWeekContext<T> {
	$implicit: T[];
}
