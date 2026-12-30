import {
	brnCalendarExitMark,
	type BrnCalendarMotionCommand,
	type BrnCalendarMotionDirection,
} from './model/brn-calendar-motion-model';

export type BrnCalendarMotionPart = 'caption' | 'weekdays' | 'weeks';

export const BRN_CALENDAR_MOTION_MARK = 'data-motion';
export const BRN_CALENDAR_MOTION_PART_MARK = 'data-brn-calendar-motion-part';
const EXITING_MARK = 'data-brn-calendar-exiting';
const OWN_MARK = /^(id|name|form|for|aria-live|aria-labelledby|data-brn-calendar-(day|month|root|cell|view))$/;

export interface BrnCalendarMotionRunnerContext {
	readonly month: HTMLElement;
	readonly afterRender: (callback: () => void) => void;
	readonly ended: () => void;
}

function exitingIn(month: HTMLElement): Element | undefined {
	return Array.from(month.children).find((child) => child.hasAttribute(EXITING_MARK));
}

function part(month: HTMLElement, name: BrnCalendarMotionPart): HTMLElement | null {
	return month.querySelector<HTMLElement>(`[${BRN_CALENDAR_MOTION_PART_MARK}="${name}"]`);
}

function withoutIdentity(copy: HTMLElement): void {
	for (const element of [copy, ...Array.from(copy.querySelectorAll('*'))]) {
		for (const name of element.getAttributeNames()) if (OWN_MARK.test(name)) element.removeAttribute(name);
	}
}

function withValues(copy: HTMLElement, month: HTMLElement): void {
	const values = Array.from(month.querySelectorAll('select'), (select) => select.value);
	copy.querySelectorAll('select').forEach((select, index) => {
		select.value = values[index] ?? '';
	});
}

function animates(element: HTMLElement): boolean {
	return typeof element.getAnimations === 'function' && element.getAnimations().length > 0;
}

function showExiting(direction: BrnCalendarMotionDirection, context: BrnCalendarMotionRunnerContext): void {
	const { month, afterRender, ended } = context;
	const copy = month.cloneNode(true);
	if (!(copy instanceof HTMLElement)) return;
	withoutIdentity(copy);
	withValues(copy, month);
	copy.setAttribute(EXITING_MARK, '');
	copy.setAttribute('aria-hidden', 'true');
	copy.setAttribute('inert', '');
	Object.assign(copy.style, { position: 'absolute', inset: '0', overflow: 'hidden', pointerEvents: 'none' });
	const weekdays = part(copy, 'weekdays');
	if (weekdays !== null) weekdays.style.opacity = '0';
	const caption = part(copy, 'caption');
	for (const element of [caption, part(copy, 'weeks')]) {
		element?.setAttribute(BRN_CALENDAR_MOTION_MARK, brnCalendarExitMark(direction));
	}
	const over = (event: Event): void => {
		if (event.target === caption) ended();
	};
	caption?.addEventListener('animationend', over);
	caption?.addEventListener('animationcancel', over);
	month.insertBefore(copy, month.firstChild);
	afterRender(() => {
		if (copy.isConnected && (caption === null || !animates(caption))) ended();
	});
}

export function brnRunCalendarMotion(command: BrnCalendarMotionCommand, context: BrnCalendarMotionRunnerContext): void {
	switch (command.type) {
		case 'show-exiting-month': {
			showExiting(command.direction, context);
			return;
		}
		case 'remove-exiting-month': {
			exitingIn(context.month)?.remove();
			return;
		}
	}
}
