import type { NgZone } from '@angular/core';
import type { BrnMs } from '@spartan-ng/brain/core';
import type { BrnPopoverEvent, BrnTriggerId } from './model/brn-popover-model';

export interface BrnHoverHost {
	readonly document: Document;
	readonly zone: NgZone;
	content(): HTMLElement | null;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
	activeTrigger(): BrnTriggerId | null;
	closeDelayOf(trigger: BrnTriggerId | null): BrnMs;
	triggerAt(node: EventTarget | null): BrnTriggerId | null;
	send(event: BrnPopoverEvent): void;
	holds?(node: Node): boolean;
}

export interface BrnHoverParts {
	hoverArea(): HTMLElement | null;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
	closeDelayOf(trigger: BrnTriggerId | null): BrnMs;
	triggerAt(node: EventTarget | null): BrnTriggerId | null;
}

export type BrnLeaveWait = 'close-delay' | 'none';
