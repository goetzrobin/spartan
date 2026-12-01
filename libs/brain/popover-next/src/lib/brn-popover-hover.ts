import type { NgZone } from '@angular/core';
import type { BrnPopoverEvent, BrnTriggerId } from './model/brn-popover-model';

export interface BrnHoverHost {
	readonly document: Document;
	readonly zone: NgZone;
	content(): HTMLElement | null;
	activeTrigger(): BrnTriggerId | null;
	send(event: BrnPopoverEvent): void;
}

function within(x: number, y: number, a: DOMRect, b: DOMRect): boolean {
	const left = Math.min(a.left, b.left);
	const right = Math.max(a.right, b.right);
	const top = Math.min(a.top, b.top);
	const bottom = Math.max(a.bottom, b.bottom);
	return x >= left && x <= right && y >= top && y <= bottom;
}

export class BrnHoverGlue {
	private _closeDelay = 0;
	private _stopBridge: (() => void) | null = null;

	constructor(private readonly _host: BrnHoverHost) {}

	triggerEntered(trigger: BrnTriggerId, delay: number, closeDelay: number): void {
		this._closeDelay = closeDelay;
		this._stopBridge?.();
		this._host.send({ type: 'hover-enter', trigger, delay });
	}

	triggerLeft(trigger: HTMLElement, event: PointerEvent): void {
		const content = this._host.content();
		if (content === null) {
			this._leave();
			return;
		}
		if (event.relatedTarget instanceof Node && content.contains(event.relatedTarget)) return;
		this._bridge(trigger, content);
	}

	triggerMoved(trigger: BrnTriggerId, delay: number): void {
		this._host.send({ type: 'hover-move', trigger, delay });
	}

	popupEntered(): void {
		this._stopBridge?.();
		const trigger = this._host.activeTrigger();
		if (trigger !== null) this._host.send({ type: 'hover-enter', trigger, delay: 0 });
	}

	popupLeft(trigger: HTMLElement | null, event: PointerEvent): void {
		if (event.relatedTarget instanceof Node && trigger?.contains(event.relatedTarget)) return;
		this._leave();
	}

	owner(): BrnTriggerId | null {
		return this._host.activeTrigger();
	}

	stop(): void {
		this._stopBridge?.();
	}

	private _leave(): void {
		this._host.send({ type: 'hover-leave', closeDelay: this._closeDelay });
	}

	private _bridge(trigger: HTMLElement, content: HTMLElement): void {
		this._stopBridge?.();
		const document = this._host.document;
		const move = (event: PointerEvent) => {
			const inside = event.target instanceof Node && content.contains(event.target);
			if (inside) {
				stop();
				return;
			}
			if (within(event.clientX, event.clientY, trigger.getBoundingClientRect(), content.getBoundingClientRect()))
				return;
			stop();
			this._host.zone.run(() => {
				this._leave();
			});
		};
		const stop = () => {
			document.removeEventListener('pointermove', move);
			this._stopBridge = null;
		};
		this._host.zone.runOutsideAngular(() => {
			document.addEventListener('pointermove', move);
		});
		this._stopBridge = stop;
	}
}
