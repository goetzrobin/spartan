import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnCalendarImports, BrnCalendarRoot } from '../index';
import { at, press, settle, text } from './brn-calendar-host.test';

@Component({
	selector: 'brn-test-nested-calendar',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCalendarRoot #outer="brnCalendarRoot" data-testid="outer" [id]="outerId()" [defaultFocusedDate]="start">
			<table brnCalendarGrid #grid="brnCalendarGrid">
				<tbody>
					@for (week of grid.weeks(); track $index) {
						<tr>
							@for (day of week; track day.getTime()) {
								<td [brnCalendarCell]="day">
									<button [brnCalendarDay]="day">{{ day.getDate() }}</button>
									@if (day.getTime() === first.getTime()) {
										<div
											brnCalendarRoot
											#inner="brnCalendarRoot"
											data-testid="inner"
											[id]="innerId()"
											[defaultFocusedDate]="start"
										>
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
	public readonly outerId = signal<string | undefined>(undefined);
	public readonly innerId = signal<string | undefined>(undefined);
	public readonly outer = viewChild.required<BrnCalendarRoot<Date>>('outer');
	public readonly inner = viewChild.required<BrnCalendarRoot<Date>>('inner');
}

async function renderNested(ids: { outer?: string; inner?: string } = {}) {
	const fixture = TestBed.createComponent(BrnTestNestedCalendar);
	const host = fixture.componentInstance;
	host.outerId.set(ids.outer);
	host.innerId.set(ids.inner);
	await settle(fixture);
	const day = (root: 'outer' | 'inner', date: number): HTMLButtonElement => {
		const mark = (root === 'outer' ? host.outer() : host.inner()).daysMark;
		const found = Array.from(
			document.querySelectorAll<HTMLButtonElement>('[data-brn-calendar-root]:not([data-outside])'),
		).find((button) => button.getAttribute('data-brn-calendar-root') === mark && text(button) === String(date));
		if (found === undefined) throw new Error(`no day ${date} in the ${root} calendar`);
		return found;
	};
	return { fixture, host, day };
}

describe('BrnCalendarRoot (a calendar nested in the cell of another)', () => {
	it('marks each day with the generated mark of its own root', async () => {
		const { host, day } = await renderNested();
		expect(host.outer().daysMark).not.toBe(host.inner().daysMark);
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

	describe('when the consumer gives both roots the same id', () => {
		const ids = { outer: 'booking', inner: 'booking' };

		it('keeps the id on both roots and still marks the days of each root apart', async () => {
			const { host, day } = await renderNested(ids);
			expect(host.outer().rootId()).toBe('booking');
			expect(host.inner().rootId()).toBe('booking');
			expect(day('outer', 15).getAttribute('data-brn-calendar-root')).not.toBe('booking');
			expect(day('outer', 15).closest('[brnCalendarRoot]')?.getAttribute('data-testid')).toBe('outer');
			expect(day('inner', 15).closest('[brnCalendarRoot]')?.getAttribute('data-testid')).toBe('inner');
		});

		it('moves keyboard focus to the day of the outer calendar', async () => {
			const { fixture, day } = await renderNested(ids);
			day('outer', 15).focus();
			await settle(fixture);
			press(day('outer', 15), 'ArrowRight');
			await settle(fixture);
			expect(document.activeElement).toBe(day('outer', 16));
		});

		it('rests the outer calendar when focus moves to a day of the nested calendar', async () => {
			const { fixture, host, day } = await renderNested(ids);
			day('outer', 15).focus();
			await settle(fixture);
			day('inner', 20).focus();
			await settle(fixture);
			expect(host.outer().state().kind).toBe('resting');
			expect(host.inner().state().kind).toBe('active');
		});
	});

	describe('when the id of the consumer holds a quote and a bracket', () => {
		const ids = { outer: 'the "main"] calendar' };

		it('renders the id as given and keeps it out of the mark of the days', async () => {
			const { day } = await renderNested(ids);
			expect(day('outer', 15).closest('[brnCalendarRoot]')?.id).toBe('the "main"] calendar');
			expect(day('outer', 15).getAttribute('data-brn-calendar-root')).not.toContain('"');
		});

		it('moves keyboard focus with the arrow keys', async () => {
			const { fixture, day } = await renderNested(ids);
			day('outer', 15).focus();
			await settle(fixture);
			press(day('outer', 15), 'ArrowRight');
			await settle(fixture);
			expect(document.activeElement).toBe(day('outer', 16));
		});
	});
});
