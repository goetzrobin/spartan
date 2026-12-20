import { By } from '@angular/platform-browser';
import { describe, expect, it } from 'vitest';
import { dayButton, days, one, press, renderCalendar, ymd } from './brn-calendar-host.test';
import { BrnCalendarRoot } from './brn-calendar-root';

describe('BrnCalendarRoot (a missed day focus)', () => {
	it('says the focus is on the day it saw it on, not on the day the key was pressed on', async () => {
		const { host, update } = await renderCalendar();
		dayButton(13).focus();
		await update();
		host.focusChanges.length = 0;
		press(dayButton(13), 'ArrowDown');
		dayButton(20).hidden = true;
		dayButton(18).focus();
		await update();
		expect(document.activeElement).toBe(dayButton(18));
		expect(dayButton(18)).toHaveAttribute('data-focused', '');
		expect(dayButton(18)).toHaveAttribute('tabindex', '0');
		expect(dayButton(13)).not.toHaveAttribute('data-focused');
		expect(host.focusChanges.map(ymd)).toEqual(['2025-8-20', '2025-8-18']);
	});

	it('rests on the day it wanted when it saw the focus outside the days', async () => {
		const { fixture, host, update } = await renderCalendar();
		const root = fixture.debugElement.query(By.directive(BrnCalendarRoot)).injector.get(BrnCalendarRoot);
		one<HTMLButtonElement>('[data-testid="before"]').focus();
		dayButton(20).dispatchEvent(new MouseEvent('click', { bubbles: true }));
		expect(root.state().kind).toBe('arriving');
		dayButton(20).hidden = true;
		await update();
		expect(root.state().kind).toBe('resting');
		expect(document.querySelectorAll('[data-focused]')).toHaveLength(0);
		expect(dayButton(20)).toHaveAttribute('tabindex', '0');
		expect(host.focusChanges.map(ymd)).toEqual(['2025-8-20']);
	});

	it('does not say the focus is on an outside day it saw the focus on', async () => {
		const { fixture, update } = await renderCalendar();
		const root = fixture.debugElement.query(By.directive(BrnCalendarRoot)).injector.get(BrnCalendarRoot);
		dayButton(13).focus();
		await update();
		press(dayButton(13), 'ArrowDown');
		dayButton(20).hidden = true;
		const outside = days().find((button) => button.hasAttribute('data-outside'));
		if (outside === undefined) throw new Error('no outside day');
		outside.focus();
		await update();
		expect(root.state().kind).toBe('resting');
		expect(document.querySelectorAll('[data-focused]')).toHaveLength(0);
	});
});
