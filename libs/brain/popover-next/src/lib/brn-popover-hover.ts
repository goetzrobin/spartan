import { DOCUMENT } from '@angular/common';
import { NgZone, type Signal, inject } from '@angular/core';
import { brnPopoverActiveTrigger } from './model/brn-popover-derived';
import type { BrnPopoverEvent, BrnPopoverState, BrnTriggerId } from './model/brn-popover-model';
import { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';

export interface BrnHoverHost {
	readonly document: Document;
	readonly zone: NgZone;
	content(): HTMLElement | null;
	activeTrigger(): BrnTriggerId | null;
	send(event: BrnPopoverEvent): void;
	holds?(node: Node): boolean;
	anchor?(): HTMLElement | null;
}

export interface BrnHoverParts {
	content(): HTMLElement | null;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
}

type HoverSource = 'trigger' | 'popup';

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

	public triggerEntered(trigger: BrnTriggerId, delay: number, closeDelay: number, focus = false): void {
		this._closeDelay = closeDelay;
		this._stopBridge?.();
		this._host.send({ type: 'hover-enter', trigger, delay, focus });
	}

	public triggerLeft(trigger: HTMLElement, event: PointerEvent): void {
		const content = this._host.content();
		const from = this._host.anchor?.() === trigger ? 'trigger' : null;
		if (content === null) {
			this._leave(from);
			return;
		}
		if (event.relatedTarget instanceof Node && this._inside(content, event.relatedTarget)) return;
		this._follow(from, content, trigger);
	}

	public triggerMoved(trigger: BrnTriggerId, delay: number): void {
		this._host.send({ type: 'hover-move', trigger, delay });
	}

	public popupEntered(): void {
		this._stopBridge?.();
		const trigger = this._host.activeTrigger();
		if (trigger !== null) this._host.send({ type: 'hover-enter', trigger, delay: 0 });
	}

	public popupLeft(trigger: HTMLElement | null, event: PointerEvent): void {
		const to = event.relatedTarget;
		if (to instanceof Node && trigger?.contains(to)) return;
		const content = this._host.content();
		if (to instanceof Node && content !== null && this._inside(content, to)) {
			this._follow('popup', content, null);
			return;
		}
		this._leave('popup');
	}

	public owner(): BrnTriggerId | null {
		return this._host.activeTrigger();
	}

	public stop(): void {
		this._stopBridge?.();
	}

	private _inside(content: HTMLElement, node: Node): boolean {
		return content.contains(node) || this._host.holds?.(node) === true;
	}

	public triggerBlurred(trigger: HTMLElement, closeDelay: number): void {
		const from = this._host.anchor?.() === trigger ? 'trigger' : undefined;
		this._host.send({ type: 'hover-leave', closeDelay, from });
	}

	private _leave(from: HoverSource | null): void {
		this._host.send({ type: 'hover-leave', closeDelay: this._closeDelay, from: from ?? undefined });
	}

	private _follow(from: HoverSource | null, content: HTMLElement, trigger: HTMLElement | null): void {
		this._stopBridge?.();
		const document = this._host.document;
		const move = (event: PointerEvent) => {
			const target = event.target;
			if (target instanceof Node && content.contains(target)) {
				stop();
				return;
			}
			if (target instanceof Node && this._host.holds?.(target) === true) return;
			if (
				trigger !== null &&
				within(event.clientX, event.clientY, trigger.getBoundingClientRect(), content.getBoundingClientRect())
			)
				return;
			stop();
			this._host.zone.run(() => {
				this._leave(from);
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

export function injectBrnHoverGlue(
	parts: BrnHoverParts,
	state: Signal<BrnPopoverState>,
	send: (event: BrnPopoverEvent) => void,
): BrnHoverGlue {
	const tree = inject(BrnOverlayTree);
	return new BrnHoverGlue({
		document: inject(DOCUMENT),
		zone: inject(NgZone),
		content: () => parts.content(),
		activeTrigger: () => brnPopoverActiveTrigger(state()),
		send,
		anchor: () => parts.triggerElement(brnPopoverActiveTrigger(state())),
		holds: (node) => {
			const content = parts.content();
			return content !== null && tree.within(content, node);
		},
	});
}
