import { dayButton, renderCalendar } from './brn-calendar-host.test';

describe('BrnCalendarRoot, a press on the selected day', () => {
	it('differs from upstream: clears the value (ng-primitives emits the day again, date-picker/date-picker-state.ts:286)', async () => {
		const { host, update } = await renderCalendar();
		dayButton(20).click();
		await update();
		expect(host.details.map((details) => details.value)).toEqual([expect.any(Date)]);

		dayButton(20).click();
		await update();
		expect(host.details.map((details) => details.value)).toEqual([expect.any(Date), null]);
	});

	it('differs from upstream: announces nothing when a value is required (ng-primitives emits the day again, date-picker/date-picker-state.ts:286)', async () => {
		const { host, update } = await renderCalendar((created) => created.required.set(true));
		dayButton(20).click();
		await update();
		dayButton(20).click();
		await update();

		expect(host.details.map((details) => details.value)).toEqual([expect.any(Date)]);
	});
});
