import type { OutputEmitterRef } from '@angular/core';
import type { BrnFormControlChangeReason, BrnFormControlRef } from '@spartan-ng/brain/form-control-next';
import type { BrnSliderChangeReason, BrnSliderCommand, BrnSliderEvent } from './model/brn-slider-model';
import type { BrnSliderNumericValue } from './model/brn-slider-numbers';

export interface BrnSliderChangeDetails {
	readonly value: BrnSliderNumericValue;
	readonly reason: BrnSliderChangeReason;
	readonly event: Event;
	readonly activeThumbIndex: number;
	cancel(): void;
}

export interface BrnSliderCommitDetails {
	readonly value: BrnSliderNumericValue;
	readonly reason: BrnSliderChangeReason;
	readonly event: Event;
}

export interface BrnSliderRunnerContext {
	readonly control: BrnFormControlRef<BrnSliderNumericValue | null>;
	readonly valueChangeDetails: OutputEmitterRef<BrnSliderChangeDetails>;
	readonly valueCommitted: OutputEmitterRef<BrnSliderNumericValue>;
	readonly valueCommittedDetails: OutputEmitterRef<BrnSliderCommitDetails>;
	readonly lookup: (id: string) => HTMLElement | null;
	readonly inputId: (index: number) => string | null;
	readonly controlElement: () => HTMLElement | null;
	readonly watchPointer: (pointerId: number) => void;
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

function controlReason(reason: BrnSliderChangeReason): BrnFormControlChangeReason {
	switch (reason) {
		case 'input-change':
			return 'input-change';
		case 'keyboard':
			return 'keyboard';
		case 'track-press':
		case 'drag':
			return 'none';
	}
}

export function brnRunSliderCommand(command: BrnSliderCommand<Event>, context: BrnSliderRunnerContext): void {
	switch (command.type) {
		case 'ask-change': {
			const { value, cause, reason, thumbIndex, ask } = command;
			try {
				context.valueChangeDetails.emit({
					value,
					reason,
					event: cause,
					activeThumbIndex: thumbIndex,
					cancel: () => {
						context.send({ type: 'change-cancelled', ask });
					},
				});
			} finally {
				context.send({ type: 'change-answered', cause, ask });
			}
			return;
		}
		case 'propose-change': {
			const { value, cause, reason, thumbIndex, swapped } = command;
			context.control.propose(value, controlReason(reason), cause, (taken) => {
				context.send({ type: 'change-settled', cause, taken, value, reason, thumbIndex, swapped });
			});
			return;
		}
		case 'commit-change': {
			context.valueCommitted.emit(command.value);
			context.valueCommittedDetails.emit({ value: command.value, reason: command.reason, event: command.cause });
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
		case 'blur-thumb': {
			const id = context.inputId(command.index);
			if (id !== null) context.lookup(id)?.blur();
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
		case 'watch-pointer': {
			context.watchPointer(command.pointerId);
			return;
		}
		case 'release-pointer': {
			const element = context.controlElement();
			if (element?.hasPointerCapture(command.pointerId)) element.releasePointerCapture(command.pointerId);
			return;
		}
	}
}
