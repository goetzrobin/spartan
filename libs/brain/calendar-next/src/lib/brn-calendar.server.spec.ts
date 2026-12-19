import {
	ChangeDetectionStrategy,
	Component,
	ErrorHandler,
	inject,
	PendingTasks,
	provideZonelessChangeDetection,
	type Type,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnCalendarImports } from '../index';

const HELD = 60;

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@for (calendar of calendars; track calendar.id) {
			<div
				brnCalendarRoot
				#root="brnCalendarRoot"
				[id]="calendar.id"
				[mode]="calendar.mode"
				[defaultValue]="calendar.value"
				[today]="today"
				[numberOfMonths]="calendar.months"
				[max]="calendar.max"
			>
				<button brnCalendarPreviousMonth>previous</button>
				<button brnCalendarNextMonth [attr.data-next]="calendar.id">next</button>
				@for (month of root.months(); track month.getTime()) {
					<h2 brnCalendarLabel [month]="month">{{ month.getFullYear() }}-{{ month.getMonth() + 1 }}</h2>
					<table brnCalendarGrid #grid="brnCalendarGrid" [month]="month">
						<thead>
							<tr>
								@for (weekday of grid.weekdays(); track weekday.getTime()) {
									<th brnCalendarWeekday>{{ weekday.getDay() }}</th>
								}
							</tr>
						</thead>
						<tbody>
							@for (week of grid.weeks(); track $index) {
								<tr>
									@for (day of week; track day.getTime()) {
										<td [brnCalendarCell]="day">
											<button [brnCalendarDay]="day">{{ day.getDate() }}</button>
										</td>
									}
								</tr>
							}
						</tbody>
					</table>
				}
			</div>
		}
	`,
})
class HeldApp {
	protected readonly _held = inject(PendingTasks).run(() => new Promise<void>((resolve) => setTimeout(resolve, HELD)));
	public readonly today = new Date(2025, 7, 15);
	public readonly calendars = [
		{ id: 'single', mode: 'single', value: new Date(2025, 7, 20), months: 1, max: undefined },
		{
			id: 'multiple',
			mode: 'multiple',
			value: [new Date(2025, 7, 4), new Date(2025, 7, 6)],
			months: 1,
			max: undefined,
		},
		{
			id: 'range',
			mode: 'range',
			value: { start: new Date(2025, 7, 10), end: new Date(2025, 7, 12) },
			months: 2,
			max: new Date(2025, 7, 31),
		},
		{ id: 'empty', mode: 'single', value: null, months: 1, max: undefined },
	] as const;
}

function renderApp(app: Type<unknown>, errors: unknown[] = []): Promise<string> {
	const handler: ErrorHandler = {
		handleError: (error: unknown) => {
			errors.push(error);
		},
	};
	const providers = [
		provideServerRendering(),
		provideZonelessChangeDetection(),
		{ provide: ErrorHandler, useValue: handler },
	];
	return renderApplication((context) => bootstrapApplication(app, { providers }, context), {
		document: '<html><head></head><body><brn-test-server-app></brn-test-server-app></body></html>',
		url: '/',
	});
}

async function errorsDuring(work: (errors: unknown[]) => Promise<unknown>): Promise<unknown[]> {
	const errors: unknown[] = [];
	const caught = (error: unknown) => {
		errors.push(error);
	};
	const uncaught = process.listeners('uncaughtException');
	const unhandled = process.listeners('unhandledRejection');
	process.removeAllListeners('uncaughtException').on('uncaughtException', caught);
	process.removeAllListeners('unhandledRejection').on('unhandledRejection', caught);
	try {
		await work(errors);
		await new Promise<void>((resolve) => setTimeout(resolve, HELD));
	} finally {
		process.removeListener('uncaughtException', caught);
		process.removeListener('unhandledRejection', caught);
		for (const listener of uncaught) process.on('uncaughtException', listener);
		for (const listener of unhandled) process.on('unhandledRejection', listener);
	}
	return errors;
}

function rootOf(html: string, id: string): string {
	const start = html.indexOf(`id="${id}"`);
	if (start === -1) throw new Error(`no calendar with the id ${id} in the server HTML`);
	const next = html.indexOf('brncalendarroot', start + 1);
	return html.slice(start, next === -1 ? undefined : next);
}

function dayTags(root: string): string[] {
	return root.match(/<button[^>]*data-brn-calendar-day[^>]*>\d+</g) ?? [];
}

function dayOf(root: string, date: number): string {
	const found = dayTags(root).find((tag) => tag.endsWith(`>${date}<`) && !tag.includes('data-outside'));
	if (found === undefined) throw new Error(`no day ${date} inside its month in the server HTML`);
	return found;
}

describe('BrnCalendar on the server', () => {
	it('has no window to measure, focus or time against', () => {
		expect(typeof globalThis.window).toBe('undefined');
	});

	it('throws nothing while the render stays open longer than a frame', async () => {
		let html = '';
		const errors = await errorsDuring(async (seen) => {
			html = await renderApp(HeldApp, seen);
		});
		expect(errors).toEqual([]);
		expect(html.match(/role="grid"/g)).toHaveLength(5);
	});

	it('renders the selected day, today and one tab stop per calendar', async () => {
		const html = await renderApp(HeldApp);
		const single = rootOf(html, 'single');
		expect(dayOf(single, 20)).toContain('data-selected=""');
		expect(dayOf(single, 20)).toContain('tabindex="0"');
		expect(dayOf(single, 15)).toContain('data-today=""');
		expect(dayOf(single, 15)).toContain('tabindex="-1"');
		expect(dayTags(single).filter((tag) => tag.includes('tabindex="0"'))).toHaveLength(1);
		const empty = rootOf(html, 'empty');
		expect(dayOf(empty, 15)).toContain('tabindex="0"');
		const marks = [single, empty].map((root) => [...new Set(root.match(/data-brn-calendar-root="[^"]*"/g))]);
		expect(marks.map((found) => found.length)).toEqual([1, 1]);
		expect(marks[0]).not.toEqual(marks[1]);
		expect(marks.flat().every((mark) => mark.startsWith('data-brn-calendar-root="brn-calendar-days-'))).toBe(true);
	});

	it('renders the marks of the multiple and the range mode, and every shown month', async () => {
		const html = await renderApp(HeldApp);
		const multiple = rootOf(html, 'multiple');
		expect(dayOf(multiple, 4)).toContain('data-selected=""');
		expect(dayOf(multiple, 6)).toContain('data-selected=""');
		expect(dayOf(multiple, 5)).not.toContain('data-selected');
		expect(multiple).toContain('aria-multiselectable="true"');
		const range = rootOf(html, 'range');
		expect(range.match(/role="grid"/g)).toHaveLength(2);
		expect(range).toContain('>2025-8<');
		expect(range).toContain('>2025-9<');
		const august = range.slice(0, range.indexOf('>2025-9<'));
		expect(dayOf(august, 10)).toContain('data-range-start=""');
		expect(dayOf(august, 11)).toContain('data-range-middle=""');
		expect(dayOf(august, 12)).toContain('data-range-end=""');
		expect(/<button[^>]*data-next="range"[^>]*>/.exec(html)?.[0]).toContain('disabled=""');
		expect(/<button[^>]*data-next="single"[^>]*>/.exec(html)?.[0]).not.toContain('disabled');
	});
});
