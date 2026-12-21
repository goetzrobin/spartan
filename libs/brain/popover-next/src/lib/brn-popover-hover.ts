import { DOCUMENT } from '@angular/common';
import { NgZone, type Signal, inject } from '@angular/core';
import { type BrnMs, type BrnPoint, type BrnSide, brnMs } from '@spartan-ng/brain/core';
import { brnAimSide, brnAimZone } from './model/brn-popover-aim';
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

function hasBox(element: HTMLElement): boolean {
	const rect = element.getBoundingClientRect();
	return rect.width > 0 || rect.height > 0;
}

export class BrnHoverGlue {
	private _stopBridge: (() => void) | null = null;

	constructor(private readonly _host: BrnHoverHost) {}

	public triggerEntered(trigger: BrnTriggerId, delay: number, via: BrnHoverVia, warm: boolean): void {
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
		this._host.send({
			type: 'hover-cross',
			closeDelay,
			from,
			exit: { x: event.clientX, y: event.clientY },
			side: this._sideOf(this._corridorStart(from), content),
		});
	}

	public exit(command: BrnHoverExitCommand): void {
		switch (command.type) {
			case 'track-hover-exit': {
				this.track(command.from, command.closeDelay, command.exit);
				return;
			}
			case 'stop-hover-exit-tracking': {
				this.stop();
				return;
			}
		}
	}

	public track(from: BrnHoverSource, closeDelay: BrnMs, exit: BrnPoint): void {
		const content = this._host.content();
		if (content === null) {
			this._leave(from, closeDelay);
			return;
		}
		this._follow(from, content, this._corridorStart(from), closeDelay, exit);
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
		const trigger = this._host.activeTrigger();
		if (trigger !== null) this._host.send({ type: 'hover-enter', trigger, delay: 0, via: 'hover', warm: false });
	}

	public popupLeft(trigger: HTMLElement | null, event: PointerEvent): void {
		const closeDelay = this._host.closeDelayOf(this._host.activeTrigger());
		const to = event.relatedTarget;
		if (to instanceof Node && trigger?.contains(to)) return;
		const content = this._host.content();
		if (to instanceof Node && content !== null && this._inside(content, to)) {
			this._host.send({
				type: 'hover-cross',
				closeDelay,
				from: { kind: 'popup' },
				exit: { x: event.clientX, y: event.clientY },
				side: null,
			});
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

	private _sideOf(start: HTMLElement | null, content: HTMLElement): BrnSide | null {
		return start === null ? null : brnAimSide(start.getBoundingClientRect(), content.getBoundingClientRect());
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

	private _waitOf(trigger: BrnTriggerId, wait: BrnLeaveWait): BrnMs {
		switch (wait) {
			case 'close-delay': {
				return this._host.closeDelayOf(trigger);
			}
			case 'none': {
				return brnMs(0);
			}
		}
	}

	private _leave(from: BrnHoverSource, closeDelay: BrnMs): void {
		this._host.send({ type: 'hover-leave', closeDelay, from, via: 'hover' });
	}

	private _blur(from: BrnHoverSource, closeDelay: BrnMs, to: BrnFocusDestination): void {
		this._host.send({ type: 'hover-leave', closeDelay, from, via: 'focus', to });
	}

	private _follow(
		from: BrnHoverSource,
		content: HTMLElement,
		trigger: HTMLElement | null,
		closeDelay: BrnMs,
		exit: BrnPoint,
	): void {
		this._stopBridge?.();
		const document = this._host.document;
		const aim = (point: BrnPoint, at: number | null) => {
			if (trigger === null) {
				gone();
				return;
			}
			const zone = brnAimZone(trigger.getBoundingClientRect(), content.getBoundingClientRect(), exit, point);
			const sample = at === null ? { kind: 'unseen' as const } : { kind: 'seen' as const, ...point, at };
			switch (zone) {
				case 'outside': {
					gone();
					return;
				}
				case 'trough':
				case 'triangle': {
					this._host.send({ type: 'hover-aim', zone, sample });
					return;
				}
			}
		};
		const move = (event: PointerEvent) => {
			const target = event.target;
			if (target instanceof Node && (content.contains(target) || this._host.holds?.(target) === true)) return;
			aim({ x: event.clientX, y: event.clientY }, event.timeStamp);
		};
		const gone = () => {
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
		if (trigger !== null) aim(exit, null);
	}
}

export function injectBrnPopoverHoverGlue(
	parts: BrnHoverParts,
	state: Signal<BrnPopoverState>,
	send: (event: BrnPopoverEvent) => void,
): BrnHoverGlue {
	const tree = inject(BrnOverlayTree);
	return new BrnHoverGlue({
		document: inject(DOCUMENT),
		zone: inject(NgZone),
		content: () => parts.hoverArea(),
		triggerElement: (trigger) => parts.triggerElement(trigger),
		activeTrigger: () => brnPopoverActiveTrigger(state()),
		closeDelayOf: (trigger) => parts.closeDelayOf(trigger),
		triggerAt: (node) => parts.triggerAt(node),
		send,
		holds: (node) => {
			const content = parts.hoverArea();
			return content !== null && tree.within(content, node);
		},
	});
}
