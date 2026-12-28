import { brnRunCalendarMotion } from './brn-calendar-motion-runner';

describe('the copy of a month that slides out', () => {
	const month = document.createElement('div');
	beforeEach(() => {
		month.innerHTML = `
			<form id="own"></form>
			<label for="first">First</label>
			<input id="first" type="radio" name="pick" form="own" checked />
			<p data-brn-calendar-motion-part="caption" aria-live="polite">June</p>`;
		document.body.append(month);
	});
	afterEach(() => month.remove());

	it('takes no id, name, form or label target from the month, so the radio of the month stays checked', () => {
		const ended = vi.fn();
		brnRunCalendarMotion(
			{ type: 'show-exiting-month', direction: 'after' },
			{ month, afterRender: () => undefined, ended },
		);
		const copy = month.querySelector<HTMLElement>('[data-brn-calendar-exiting]');
		expect(copy).not.toBeNull();
		expect(copy?.querySelectorAll('[id], [name], [form], [for], [aria-live]')).toHaveLength(0);
		expect(copy?.querySelector('input')?.type).toBe('radio');
		expect(month.querySelector<HTMLInputElement>(':scope > input')?.checked).toBe(true);
		expect(copy).toHaveAttribute('inert');
		expect(copy).toHaveAttribute('aria-hidden', 'true');
		expect(ended).not.toHaveBeenCalled();
	});

	it('ends the slide after the render when the caption of the copy has no animation, and is removed on command', () => {
		const ended = vi.fn();
		const renders: (() => void)[] = [];
		const context = { month, afterRender: (callback: () => void) => renders.push(callback), ended };
		brnRunCalendarMotion({ type: 'show-exiting-month', direction: 'before' }, context);
		expect(ended).not.toHaveBeenCalled();
		renders.forEach((callback) => callback());
		expect(ended).toHaveBeenCalledOnce();
		brnRunCalendarMotion({ type: 'remove-exiting-month' }, context);
		expect(month.querySelector('[data-brn-calendar-exiting]')).toBeNull();
	});
});
