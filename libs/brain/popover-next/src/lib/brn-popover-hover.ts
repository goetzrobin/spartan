import { DOCUMENT } from '@angular/common';
import { NgZone, type Signal, inject } from '@angular/core';
import { type BrnMs, brnMs } from '@spartan-ng/brain/core';
import { brnPopoverActiveTrigger } from './model/brn-popover-derived';
import type {
	BrnFocusDestination,
	BrnHoverExitCommand,
	BrnHoverSource,
	BrnHoverVia,
	BrnPopoverEvent,
	BrnPopoverState,
	BrnTriggerId,
} from './model/brn-popover-model';
import { BrnOverlayTree } from './overlay-tree/brn-overlay-tree';

export interface BrnHoverHost {
	readonly document: Document;
	readonly zone: NgZone;
	content(): HTMLElement | null;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
	activeTrigger(): BrnTriggerId | null;
	closeDelayOf(trigger: BrnTriggerId | null): number;
	triggerAt(node: EventTarget | null): BrnTriggerId | null;
	send(event: BrnPopoverEvent): void;
	holds?(node: Node): boolean;
}

export interface BrnHoverParts {
	content(): HTMLElement | null;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
	closeDelayOf(trigger: BrnTriggerId | null): number;
	triggerAt(node: EventTarget | null): BrnTriggerId | null;
}

export type BrnLeaveWait = 'close-delay' | 'none';

type Point = readonly [number, number];

function corners(rect: DOMRect): Point[] {
	return [
		[rect.left, rect.top],
		[rect.right, rect.top],
		[rect.right, rect.bottom],
		[rect.left, rect.bottom],
	];
}

function cross(origin: Point, a: Point, b: Point): number {
	return (a[0] - origin[0]) * (b[1] - origin[1]) - (a[1] - origin[1]) * (b[0] - origin[0]);
}

function hull(points: readonly Point[]): Point[] {
	const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const half = (input: readonly Point[]): Point[] => {
		const chain: Point[] = [];
		for (const point of input) {
			for (
				let last = chain.length - 1;
				last > 0 && cross(chain[last - 1] ?? point, chain[last] ?? point, point) <= 0;
				last--
			) {
				chain.pop();
			}
			chain.push(point);
		}
		return chain.slice(0, -1);
	};
	return [...half(sorted), ...half(sorted.reverse())];
}

export function brnHoverCorridorHolds(x: number, y: number, trigger: DOMRect, popup: DOMRect, slack = 1): boolean {
	const outline = hull([...corners(trigger), ...corners(popup)]);
	const point: Point = [x, y];
	return outline.every((from, index) => {
		const to = outline[(index + 1) % outline.length] ?? from;
		const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
		return length === 0 || cross(from, to, point) / length >= -slack;
	});
}

function hasBox(element: HTMLElement): boolean {
	const rect = element.getBoundingClientRect();
	return rect.width > 0 || rect.height > 0;
}

export class BrnHoverGlue {
	private _stopBridge: (() => void) | null = null;

	constructor(private readonly _host: BrnHoverHost) {}

	public triggerEntered(trigger: BrnTriggerId, delay: number, via: BrnHoverVia, warm: boolean): void {
		this._stopBridge?.();
		this._host.send({ type: 'hover-enter', trigger, delay, via, warm });
	}

	public triggerLeft(trigger: BrnTriggerId, _element: HTMLElement, event: PointerEvent): void {
		const closeDelay = this._host.closeDelayOf(trigger);
		const content = this._host.content();
		const from: BrnHoverSource = { kind: 'trigger', trigger };
		if (content === null) {
			this._leave(from, closeDelay);
			return;
		}
		if (event.relatedTarget instanceof Node && this._inside(content, event.relatedTarget)) return;
		if (!hasBox(content)) {
			this._leave(from, closeDelay);
			return;
		}
		this._host.send({ type: 'hover-cross', closeDelay: brnMs(closeDelay), from });
	}

	public exit(command: BrnHoverExitCommand): void {
		switch (command.type) {
			case 'track-hover-exit': {
				this.track(command.from, command.closeDelay);
				return;
			}
			case 'stop-hover-exit-tracking': {
				this.stop();
				return;
			}
		}
	}

	public track(from: BrnHoverSource, closeDelay: BrnMs): void {
		const content = this._host.content();
		if (content === null) {
			this._leave(from, closeDelay);
			return;
		}
		this._follow(from, content, this._corridorStart(from), closeDelay);
	}

	public triggerMoved(trigger: BrnTriggerId, delay: number): void {
		this._host.send({ type: 'hover-move', trigger, delay });
	}

	public popupBlurred(trigger: HTMLElement | null, event: FocusEvent): void {
		const to = event.relatedTarget;
		const content = this._host.content();
		if (to instanceof Node && (trigger?.contains(to) === true || (content !== null && this._inside(content, to))))
			return;
		this._blur({ kind: 'popup' }, this._host.closeDelayOf(this._host.activeTrigger()), this._destination(to));
	}

	public popupEntered(): void {
		this._stopBridge?.();
		const trigger = this._host.activeTrigger();
		if (trigger !== null) this._host.send({ type: 'hover-enter', trigger, delay: 0, via: 'hover', warm: false });
	}

	public popupLeft(trigger: HTMLElement | null, event: PointerEvent): void {
		const closeDelay = this._host.closeDelayOf(this._host.activeTrigger());
		const to = event.relatedTarget;
		if (to instanceof Node && trigger?.contains(to)) return;
		const content = this._host.content();
		if (to instanceof Node && content !== null && this._inside(content, to)) {
			this._host.send({ type: 'hover-cross', closeDelay: brnMs(closeDelay), from: { kind: 'popup' } });
			return;
		}
		this._leave({ kind: 'popup' }, closeDelay);
	}

	public triggerDisabled(trigger: BrnTriggerId): void {
		this._host.send({ type: 'trigger-disabled', trigger });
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

	public triggerLeftNow(trigger: BrnTriggerId, wait: BrnLeaveWait): void {
		this._leave({ kind: 'trigger', trigger }, this._waitOf(trigger, wait));
	}

	public triggerBlurred(trigger: BrnTriggerId, wait: BrnLeaveWait, to: EventTarget | null): void {
		this._blur({ kind: 'trigger', trigger }, this._waitOf(trigger, wait), this._destination(to));
	}

	private _corridorStart(from: BrnHoverSource): HTMLElement | null {
		switch (from.kind) {
			case 'trigger': {
				return this._host.triggerElement(from.trigger);
			}
			case 'popup': {
				return null;
			}
		}
	}

	private _destination(node: EventTarget | null): BrnFocusDestination {
		const trigger = this._host.triggerAt(node);
		return trigger === null ? { kind: 'elsewhere' } : { kind: 'trigger', trigger };
	}

	private _waitOf(trigger: BrnTriggerId, wait: BrnLeaveWait): number {
		switch (wait) {
			case 'close-delay': {
				return this._host.closeDelayOf(trigger);
			}
			case 'none': {
				return 0;
			}
		}
	}

	private _leave(from: BrnHoverSource, closeDelay: number): void {
		this._host.send({ type: 'hover-leave', closeDelay, from, via: 'hover' });
	}

	private _blur(from: BrnHoverSource, closeDelay: number, to: BrnFocusDestination): void {
		this._host.send({ type: 'hover-leave', closeDelay, from, via: 'focus', to });
	}

	private _follow(from: BrnHoverSource, content: HTMLElement, trigger: HTMLElement | null, closeDelay: number): void {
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
				brnHoverCorridorHolds(
					event.clientX,
					event.clientY,
					trigger.getBoundingClientRect(),
					content.getBoundingClientRect(),
				)
			)
				return;
			gone();
		};
		const gone = () => {
			stop();
			this._host.zone.run(() => {
				this._leave(from, closeDelay);
			});
		};
		const stop = () => {
			document.removeEventListener('pointermove', move);
			document.documentElement.removeEventListener('pointerleave', gone);
			this._stopBridge = null;
		};
		this._host.zone.runOutsideAngular(() => {
			document.addEventListener('pointermove', move);
			document.documentElement.addEventListener('pointerleave', gone);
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
		triggerElement: (trigger) => parts.triggerElement(trigger),
		activeTrigger: () => brnPopoverActiveTrigger(state()),
		closeDelayOf: (trigger) => parts.closeDelayOf(trigger),
		triggerAt: (node) => parts.triggerAt(node),
		send,
		holds: (node) => {
			const content = parts.content();
			return content !== null && tree.within(content, node);
		},
	});
}
