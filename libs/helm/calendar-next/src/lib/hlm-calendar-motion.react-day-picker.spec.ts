import { signal } from '@angular/core';
import { render, screen, within } from '@testing-library/angular';
import { userEvent } from 'vitest/browser';
import { HlmCalendarImports } from '../index';

const today = new Date(2025, 1, 10);
const SLOW = `
	@keyframes test-motion { from { opacity: 0.99; } to { opacity: 1; } }
	[data-motion] { animation: test-motion 60s; }`;

const all = (selector: string): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>(selector));
const months = (): HTMLElement[] => all('[data-animated-month]');
const part = (name: string): HTMLElement[] => all(`[data-brn-calendar-motion-part="${name}"]`);
const captions = (): HTMLElement[] => part('caption');
const texts = (): string[] => captions().map((caption) => caption.textContent.trim());
const motions = (name: string): (string | undefined)[] => part(name).map((element) => element.dataset['motion']);
const root = (): HTMLElement => screen.getByTestId('calendar');
const nav = (): HTMLElement => screen.getByRole('navigation');
const press = async (name: 'next' | 'previous'): Promise<void> => {
	await userEvent.click(screen.getByRole('button', { name: `Go to the ${name} month` }));
};

describe('HlmCalendar (react-day-picker useAnimation)', () => {
	const style = document.createElement('style');
	beforeEach(() => {
		style.textContent = SLOW;
		document.head.append(style);
	});
	afterEach(() => style.remove());

	const shown = async (attributes = 'animate'): Promise<void> => {
		await render(`<hlm-calendar data-testid="calendar" [today]="today" ${attributes} />`, {
			imports: [...HlmCalendarImports],
			componentProperties: { today },
		});
	};
	const ended = async (): Promise<void> => {
		captions()[0]?.dispatchEvent(new Event('animationend'));
		await vi.waitFor(() => expect(root().style.isolation).toBe(''));
	};
	const counts = (): number[] => [months(), captions(), part('weekdays'), part('weeks')].map(({ length }) => length);

	it('renders two animated month, caption, weekday and week containers [rdp-232] [rdp-233] [rdp-234] [rdp-235]', async () => {
		await shown('animate numberOfMonths="2"');
		expect(counts()).toEqual([2, 2, 2, 2]);
	});

	it('keeps snapshots for four animated containers of each kind [rdp-236] [rdp-237] [rdp-238] [rdp-239]', async () => {
		await shown('animate numberOfMonths="2"');
		await press('next');
		expect(counts()).toEqual([4, 4, 4, 4]);
	});

	it('keeps February as the exiting month and shows March as the entering month [rdp-240] [rdp-241]', async () => {
		await shown();
		await press('next');
		expect(texts()).toEqual(['February 2025', 'March 2025']);
	});

	it('when navigating again: keeps February as the exiting month, shows April as the entering one [rdp-242] [rdp-243]', async () => {
		await shown();
		await press('next');
		await press('next');
		expect(texts()).toEqual(['February 2025', 'April 2025']);
	});

	it('after a previous animation ends: shows April as the exiting month, May as the entering one, two containers of each kind and no old enter mark [rdp-244] [rdp-245] [rdp-246] [rdp-247] [rdp-248] [rdp-249] [rdp-250] [rdp-251]', async () => {
		await shown();
		await press('next');
		await press('next');
		await ended();
		await press('next');
		expect(texts()).toEqual(['April 2025', 'May 2025']);
		expect(counts()).toEqual([2, 2, 2, 2]);
		expect([motions('caption')[0], motions('weeks')[0]]).toEqual(['exit-before', 'exit-before']);
	});

	it('marks the exiting parts before exit, the entering ones after enter [rdp-252] [rdp-253] [rdp-254] [rdp-255]', async () => {
		await shown();
		await press('next');
		expect(motions('caption')).toEqual(['exit-before', 'enter-after']);
		expect(motions('weeks')).toEqual(['exit-before', 'enter-after']);
	});

	it('marks the exiting parts after exit, the entering ones before enter [rdp-256] [rdp-257] [rdp-258] [rdp-259]', async () => {
		await shown();
		await press('previous');
		expect(texts()).toEqual(['February 2025', 'January 2025']);
		expect(motions('caption')).toEqual(['exit-after', 'enter-before']);
		expect(motions('weeks')).toEqual(['exit-after', 'enter-before']);
	});

	it('when a month is exiting: one nav and two containers of each other kind [rdp-260] [rdp-261] [rdp-262] [rdp-263] [rdp-264]', async () => {
		await shown();
		await press('next');
		expect(all('nav')).toHaveLength(1);
		expect(counts()).toEqual([2, 2, 2, 2]);
	});

	it('isolates the root and places the nav above the exiting month [rdp-265] [rdp-266]', async () => {
		await shown();
		await press('next');
		expect(root().style.isolation).toBe('isolate');
		expect(nav().style.zIndex).toBe('1');
		expect(nav().style.pointerEvents).toBe('none');
		const buttons = within(nav()).getAllByRole('button');
		expect(buttons.map(({ style: { pointerEvents } }) => pointerEvents)).toEqual(['auto', 'auto']);
	});

	it('raises the month buttons around the caption and leaves their pointer rule to the page', async () => {
		await shown('animate navLayout="around"');
		await press('next');
		const buttons = ['previous', 'next'].map((name) =>
			within(months()[0] ?? root()).getByRole('button', { name: `Go to the ${name} month` }),
		);
		expect(buttons.map(({ style: { zIndex } }) => zIndex)).toEqual(['1', '1']);
		expect(buttons.map(({ style: { pointerEvents } }) => pointerEvents)).toEqual(['', '']);
	});

	it('positions the months, hides what overflows, and takes the old one from the pointer and from assistive technology [rdp-267] [rdp-268] [rdp-269] [rdp-270] [rdp-271] [rdp-272] [rdp-273]', async () => {
		await shown();
		await press('next');
		const [outer, inner] = months();
		expect(outer?.style.position).toBe('relative');
		expect(outer?.style.overflow).toBe('hidden');
		expect(inner?.style.overflow).toBe('hidden');
		expect(inner?.style.pointerEvents).toBe('none');
		expect(inner?.style.position).toBe('absolute');
		expect(inner).toHaveAttribute('aria-hidden', 'true');
		expect(part('weekdays').map(({ style: { opacity } }) => opacity)).toEqual(['0', '']);
	});

	it('marks the entering caption and weeks after enter [rdp-274] [rdp-275]', async () => {
		await shown();
		await press('next');
		expect([motions('caption')[1], motions('weeks')[1]]).toEqual(['enter-after', 'enter-after']);
	});

	it('when the animation ends: keeps one container of each kind and clears the styles and marks [rdp-276] [rdp-277] [rdp-278] [rdp-279] [rdp-280] [rdp-281] [rdp-282] [rdp-283] [rdp-284] [rdp-285] [rdp-286]', async () => {
		await shown();
		await press('next');
		await ended();
		expect(all('nav')).toHaveLength(1);
		expect(counts()).toEqual([1, 1, 1, 1]);
		expect(texts()).toEqual(['March 2025']);
		expect(root().style.isolation).toBe('');
		expect(nav().style.zIndex).toBe('');
		expect(months()[0]?.style.position).toBe('');
		expect(months()[0]?.style.overflow).toBe('');
		expect([...motions('caption'), ...motions('weeks')]).toEqual([undefined, undefined]);
	});

	it('animates nothing without the input [rdp-228] [rdp-229] [rdp-230] [rdp-231]', async () => {
		await shown('');
		await press('next');
		expect(counts()).toEqual([0, 0, 0, 0]);
		expect(all('[data-motion]')).toEqual([]);
		expect(screen.getByRole('grid')).toHaveAccessibleName('March 2025');
	});

	it('leaves no old month behind where the browser can not say what animates', async () => {
		const known = Object.getOwnPropertyDescriptor(Element.prototype, 'getAnimations');
		if (known === undefined) throw new Error('getAnimations is not on Element');
		Reflect.deleteProperty(Element.prototype, 'getAnimations');
		try {
			await shown();
			await press('next');
			await vi.waitFor(() => expect(texts()).toEqual(['March 2025']));
		} finally {
			Object.defineProperty(Element.prototype, 'getAnimations', known);
		}
	});

	it('leaves no old month behind when the styles animate nothing, as with reduced motion', async () => {
		style.textContent = '[data-motion] { animation: none; }';
		await shown();
		await press('next');
		await vi.waitFor(() => expect(texts()).toEqual(['March 2025']));
		expect(root().style.isolation).toBe('');
	});

	it('does not slide while a day has the focus, and the focus reaches the day of the new month', async () => {
		await shown();
		await userEvent.click(screen.getByRole('button', { name: 'Today, Monday, February 10, 2025' }));
		await userEvent.keyboard('{PageDown}');
		await vi.waitFor(() => expect(document.activeElement).toHaveAttribute('aria-label', 'Monday, March 10, 2025'));
		expect(texts()).toEqual(['March 2025']);
	});

	it('gives the old month no id twice, no day to focus and no tab stop', async () => {
		await shown('animate captionLayout="dropdown"');
		await press('next');
		const ids = all('[id]').map(({ id }) => id);
		expect(new Set(ids).size).toBe(ids.length);
		const [, old] = months();
		expect(old).toHaveAttribute('inert');
		expect(old?.querySelector('[data-brn-calendar-day]')).toBeNull();
		expect(old?.querySelector('select')?.value).toBe('1');
	});

	it('does not slide when an untouched calendar follows a value that arrives later', async () => {
		const value = signal<Date | null>(null);
		const view = await render(`<hlm-calendar data-testid="calendar" [today]="today" animate [value]="value()" />`, {
			imports: [...HlmCalendarImports],
			componentProperties: { today, value },
		});
		value.set(new Date(2025, 5, 3));
		await view.fixture.whenStable();
		expect(texts()).toEqual(['June 2025']);
	});

	it('slides when the parent changes the month of an untouched calendar', async () => {
		const month = signal(today);
		const view = await render(`<hlm-calendar data-testid="calendar" [today]="today" animate [month]="month()" />`, {
			imports: [...HlmCalendarImports],
			componentProperties: { today, month },
		});
		month.set(new Date(2025, 2, 1));
		await view.fixture.whenStable();
		expect(texts()).toEqual(['February 2025', 'March 2025']);
	});

	it('leaves nothing behind when a view replaces the months during a slide', async () => {
		await shown('animate captionLayout="views"');
		await press('next');
		await userEvent.click(screen.getByRole('button', { name: 'March 2025' }));
		await vi.waitFor(() => expect(months()).toEqual([]));
		expect(root().style.isolation).toBe('');
	});
});
