import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnCalendarImports, BrnCalendarRoot } from '../index';
import { at, press, settle, text } from './brn-calendar-host.test';

@Component({
	selector: 'brn-test-nested-calendar',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCalendarRoot #outer="brnCalendarRoot" data-testid="outer" [defaultFocusedDate]="start">
			<table brnCalendarGrid #grid="brnCalendarGrid">
				<tbody>
					@for (week of grid.weeks(); track $index) {
						<tr>
							@for (day of week; track day.getTime()) {
								<td [brnCalendarCell]="day">
									<button [brnCalendarDay]="day">{{ day.getDate() }}</button>
									@if (day.getTime() === first.getTime()) {
										<div brnCalendarRoot #inner="brnCalendarRoot" data-testid="inner" [defaultFocusedDate]="start">
											<table brnCalendarGrid #innerGrid="brnCalendarGrid">
												<tbody>
													@for (innerWeek of innerGrid.weeks(); track $index) {
														<tr>
															@for (innerDay of innerWeek; track innerDay.getTime()) {
																<td [brnCalendarCell]="innerDay">
																	<button [brnCalendarDay]="innerDay">{{ innerDay.getDate() }}</button>
																</td>
															}
														</tr>
													}
												</tbody>
											</table>
										</div>
									}
								</td>
							}
						</tr>
					}
				</tbody>
			</table>
		</div>
	`,
})
class BrnTestNestedCalendar {
	public readonly start = at(2025, 8, 15);
	public readonly first = at(2025, 8, 1);
	public readonly outer = viewChild.required<BrnCalendarRoot<Date>>('outer');
	public readonly inner = viewChild.required<BrnCalendarRoot<Date>>('inner');
}

async function renderNested() {
	const fixture = TestBed.createComponent(BrnTestNestedCalendar);
	await settle(fixture);
	const host = fixture.componentInstance;
	const day = (root: 'outer' | 'inner', date: number): HTMLButtonElement => {
		const id = (root === 'outer' ? host.outer() : host.inner()).rootId();
		const found = Array.from(
			document.querySelectorAll<HTMLButtonElement>(`[data-brn-calendar-root="${id}"]:not([data-outside])`),
		).find((button) => text(button) === String(date));
		if (found === undefined) throw new Error(`no day ${date} in the ${root} calendar`);
		return found;
	};
	return { fixture, host, day };
}

describe('BrnCalendarRoot (a calendar nested in the cell of another)', () => {
	it('marks each day with the id of its own root', async () => {
		const { host, day } = await renderNested();
		expect(host.outer().rootId()).not.toBe(host.inner().rootId());
		expect(day('outer', 15).closest('[brnCalendarRoot]')?.getAttribute('data-testid')).toBe('outer');
		expect(day('inner', 15).closest('[brnCalendarRoot]')?.getAttribute('data-testid')).toBe('inner');
	});

	it('rests the outer calendar when focus moves from its day to a day of the nested calendar', async () => {
		const { fixture, host, day } = await renderNested();
		day('outer', 15).focus();
		await settle(fixture);
		expect(host.outer().state().kind).toBe('active');
		expect(host.inner().state().kind).toBe('pristine');
		day('inner', 20).focus();
		await settle(fixture);
		expect(host.outer().state().kind).toBe('resting');
		expect(host.inner().state().kind).toBe('active');
	});

	it('keeps the outer calendar active when focus moves between two of its own days', async () => {
		const { fixture, host, day } = await renderNested();
		day('outer', 15).focus();
		await settle(fixture);
		day('outer', 20).focus();
		await settle(fixture);
		expect(host.outer().state().kind).toBe('active');
	});

	it('moves keyboard focus to the day of the outer calendar, not to the same date of the nested one', async () => {
		const { fixture, day } = await renderNested();
		day('outer', 15).focus();
		await settle(fixture);
		press(day('outer', 15), 'ArrowRight');
		await settle(fixture);
		expect(document.activeElement).toBe(day('outer', 16));
		expect(document.activeElement).not.toBe(day('inner', 16));
	});
});
