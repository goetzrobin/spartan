import type { OutputEmitterRef } from '@angular/core';
import type { BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import type { BrnSliderChangeOrigin, BrnSliderCommand, BrnSliderEvent } from './model/brn-slider-model';
import type { BrnSliderNumericValue } from './model/brn-slider-numbers';

export interface BrnSliderCommitDetails {
	readonly value: BrnSliderNumericValue;
	readonly reason: BrnSliderChangeOrigin;
	readonly event: Event;
}

export interface BrnSliderRunnerContext {
	readonly control: BrnFormControlRef<BrnSliderNumericValue | null>;
	readonly valueCommitted: OutputEmitterRef<BrnSliderNumericValue>;
	readonly valueCommittedDetails: OutputEmitterRef<BrnSliderCommitDetails>;
	readonly lookup: (id: string) => HTMLElement | null;
	readonly inputId: (index: number) => string | null;
	readonly controlElement: () => HTMLElement | null;
	readonly send: (event: BrnSliderEvent<Event>) => void;
}

interface BrnSliderFocusOptions extends FocusOptions {
	readonly focusVisible: boolean;
}

const POINTER_FOCUS: BrnSliderFocusOptions = { preventScroll: true, focusVisible: false };
const KEYBOARD_FOCUS: BrnSliderFocusOptions = { preventScroll: true, focusVisible: true };
const FOCUS_EVENTS = ['blur', 'focusout', 'focus', 'focusin'] as const;

function stop(event: Event): void {
	event.stopPropagation();
}

function refocus(element: HTMLElement | null): void {
	if (element === null) return;
	for (const type of FOCUS_EVENTS) element.addEventListener(type, stop);
	element.blur();
	element.focus(KEYBOARD_FOCUS);
	for (const type of FOCUS_EVENTS) element.removeEventListener(type, stop);
}

function capture(element: HTMLElement | null, pointerId: number): void {
	try {
		element?.setPointerCapture(pointerId);
	} catch (error) {
		if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error;
	}
}

export function brnRunSliderCommand(command: BrnSliderCommand<Event>, context: BrnSliderRunnerContext): void {
	switch (command.type) {
		case 'propose-change': {
			const { value, cause, origin, thumbIndex, swapped } = command;
			context.control.propose(value, 'none', cause, (taken) => {
				context.send({ type: 'change-settled', cause, taken, value, origin, thumbIndex, swapped });
			});
			return;
		}
		case 'commit-change': {
			context.valueCommitted.emit(command.value);
			context.valueCommittedDetails.emit({ value: command.value, reason: command.origin, event: command.cause });
			return;
		}
		case 'focus-thumb': {
			const id = context.inputId(command.index);
			if (id !== null) context.lookup(id)?.focus(command.visible ? KEYBOARD_FOCUS : POINTER_FOCUS);
			return;
		}
		case 'refocus-thumb': {
			const id = context.inputId(command.index);
			refocus(id === null ? null : context.lookup(id));
			return;
		}
		case 'release-focus': {
			context.control.focusLost();
			return;
		}
		case 'prevent-default': {
			command.cause.preventDefault();
			return;
		}
		case 'stop-propagation': {
			command.cause.stopPropagation();
			return;
		}
		case 'capture-pointer': {
			capture(context.controlElement(), command.pointerId);
			return;
		}
		case 'release-pointer': {
			const element = context.controlElement();
			if (element?.hasPointerCapture(command.pointerId)) element.releasePointerCapture(command.pointerId);
			return;
		}
	}
}
