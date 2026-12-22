import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrnCalendarImports } from '../index';
import { at, dayButton, one, settle } from './brn-calendar-host.test';
import type { BrnCalendarMode, BrnCalendarValue } from './model/brn-calendar-selection';

@Component({
	selector: 'brn-test-calendar-form',
	imports: [BrnCalendarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form id="inner" data-testid="inner">
			<div
				brnCalendarRoot
				data-testid="calendar"
				[mode]="mode()"
				resetOnSelect
				[defaultValue]="defaultValue()"
				[defaultFocusedDate]="start"
				[name]="name()"
				[form]="form()"
				[disabled]="disabled()"
				[readOnly]="readOnly()"
			>
				<brn-calendar-inputs />
				<table brnCalendarGrid #grid="brnCalendarGrid">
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
			</div>
		</form>
		<form id="other" data-testid="other"></form>
	`,
})
class BrnTestCalendarForm {
	public readonly start = at(2025, 8, 15);
	public readonly mode = signal<BrnCalendarMode>('single');
	public readonly defaultValue = signal<BrnCalendarValue<Date>>(null);
	public readonly name = signal<string | undefined>('date');
	public readonly form = signal<string | undefined>(undefined);
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
}

async function renderForm(configure: (host: BrnTestCalendarForm) => void = () => undefined) {
	const fixture = TestBed.createComponent(BrnTestCalendarForm);
	configure(fixture.componentInstance);
	await settle(fixture);
	const submitted = (form: 'inner' | 'other', name = 'date'): FormDataEntryValue[] =>
		new FormData(one<HTMLFormElement>(`[data-testid="${form}"]`)).getAll(name);
	return { fixture, host: fixture.componentInstance, submitted, update: () => settle(fixture) };
}

describe('BrnCalendarInputs', () => {
	it('submits the selected day under the name as a year, month and day', async () => {
		const { submitted } = await renderForm((host) => host.defaultValue.set(at(2025, 8, 5)));
		expect(submitted('inner')).toEqual(['2025-08-05']);
	});

	it('submits an empty entry while no day is selected and follows a press', async () => {
		const { submitted, update } = await renderForm();
		expect(submitted('inner')).toEqual(['']);
		dayButton(20).click();
		await update();
		expect(submitted('inner')).toEqual(['2025-08-20']);
	});

	it('submits one entry per day of the multiple mode, and none when it is empty', async () => {
		const { host, submitted, update } = await renderForm((host) => {
			host.mode.set('multiple');
			host.defaultValue.set([at(2025, 8, 6), at(2025, 8, 4)]);
		});
		expect(submitted('inner')).toEqual(['2025-08-06', '2025-08-04']);
		dayButton(6).click();
		dayButton(4).click();
		await update();
		expect(host.mode()).toBe('multiple');
		expect(submitted('inner')).toEqual([]);
	});

	it('submits the start and the end of a range, with an empty entry for a missing end', async () => {
		const { submitted, update } = await renderForm((host) => {
			host.mode.set('range');
			host.defaultValue.set({ start: at(2025, 8, 10), end: at(2025, 8, 12) });
		});
		expect(submitted('inner')).toEqual(['2025-08-10', '2025-08-12']);
		dayButton(20).click();
		await update();
		expect(submitted('inner')).toEqual(['2025-08-20', '']);
	});

	it('submits nothing without a name and leaves no name attribute on the root', async () => {
		const { host, submitted, update } = await renderForm((host) => {
			host.name.set(undefined);
			host.defaultValue.set(at(2025, 8, 5));
		});
		expect(Array.from(new FormData(one<HTMLFormElement>('[data-testid="inner"]')).keys())).toEqual([]);
		host.name.set('date');
		await update();
		expect(submitted('inner')).toEqual(['2025-08-05']);
		expect(one('[data-testid="calendar"]').hasAttribute('name')).toBe(false);
	});

	it('submits nothing while disabled, and still submits while read-only', async () => {
		const { host, submitted, update } = await renderForm((host) => {
			host.defaultValue.set(at(2025, 8, 5));
			host.disabled.set(true);
		});
		expect(submitted('inner')).toEqual([]);
		host.disabled.set(false);
		host.readOnly.set(true);
		await update();
		expect(submitted('inner')).toEqual(['2025-08-05']);
	});

	it('submits with the form named by the form input', async () => {
		const { submitted } = await renderForm((host) => {
			host.defaultValue.set(at(2025, 8, 5));
			host.form.set('other');
		});
		expect(submitted('other')).toEqual(['2025-08-05']);
		expect(submitted('inner')).toEqual([]);
	});
});
