import type { NgZone } from '@angular/core';
import { type BrnMs, type BrnPoint, brnMs } from '@spartan-ng/brain/core';
import { brnAimSide, brnAimZone } from './model/brn-popover-aim';
import type {
	BrnFocusDestination,
	BrnHoverExitCommand,
	BrnHoverSource,
	BrnHoverVia,
	BrnPopoverEvent,
	BrnTriggerId,
} from './model/brn-popover-model';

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
		const to = event.relatedTarget;
		if (to instanceof Node && content?.contains(to)) return;
		if (this._nested(to)) {
			this._reachNested(from);
			return;
		}
		if (content === null || !hasBox(content)) {
			this._leave(from, closeDelay);
			return;
		}
		this._cross(from, closeDelay, event);
	}

	public exit(command: BrnHoverExitCommand): void {
		switch (command.type) {
			case 'track-hover-exit': {
				this.track(command.from, command.closeDelay, command.exit);
				return;
			}
			case 'track-nested-exit': {
				this._followNested(command.from);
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
		if (to instanceof Node && this._host.content()?.contains(to)) {
			this._cross({ kind: 'popup' }, closeDelay, event);
			return;
		}
		if (this._nested(to)) {
			this._reachNested({ kind: 'popup' });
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
		return content.contains(node) || this._nested(node);
	}

	private _nested(node: EventTarget | null): boolean {
		return node instanceof Node && this._host.holds?.(node) === true;
	}

	private _over(event: PointerEvent, content: HTMLElement | null): 'content' | 'nested' | 'page' {
		const path = event.composedPath();
		if (path.some((node) => node instanceof Node && content?.contains(node))) return 'content';
		return path.some((node) => this._nested(node)) ? 'nested' : 'page';
	}

	private _cross(from: BrnHoverSource, closeDelay: BrnMs, { clientX: x, clientY: y }: PointerEvent): void {
		this._host.send({ type: 'hover-cross', closeDelay, from, exit: { x, y } });
	}

	private _reachNested(from: BrnHoverSource): void {
		this._host.send({ type: 'hover-nested', from });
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
		const aim = (point: BrnPoint, at: number | null) => {
			if (trigger === null) {
				gone();
				return;
			}
			const start = trigger.getBoundingClientRect();
			const end = content.getBoundingClientRect();
			const zone = brnAimZone(start, end, exit, point);
			const sample = at === null ? { kind: 'unseen' as const } : { kind: 'seen' as const, ...point, at };
			switch (zone) {
				case 'outside': {
					gone();
					return;
				}
				case 'trough':
				case 'triangle': {
					this._host.send({ type: 'hover-aim', zone, side: brnAimSide(start, end), sample });
					return;
				}
			}
		};
		const move = (event: PointerEvent) => {
			switch (this._over(event, content)) {
				case 'content': {
					return;
				}
				case 'nested': {
					this._reachNested(from);
					return;
				}
				case 'page': {
					aim({ x: event.clientX, y: event.clientY }, event.timeStamp);
					return;
				}
			}
		};
		const gone = () => {
			this._gone(from, closeDelay);
		};
		this._listen(move, gone);
		if (trigger !== null) aim(exit, null);
	}

	private _followNested(from: BrnHoverSource): void {
		const gone = () => {
			this._gone(from, this._host.closeDelayOf(this._host.activeTrigger()));
		};
		const move = (event: PointerEvent) => {
			if (this._over(event, this._host.content()) === 'page') this._leaveNested(from, event);
		};
		this._listen(move, gone);
	}

	private _leaveNested(from: BrnHoverSource, event: PointerEvent): void {
		switch (from.kind) {
			case 'trigger': {
				this._host.zone.run(() => {
					this._cross(from, this._host.closeDelayOf(from.trigger), event);
				});
				return;
			}
			case 'popup': {
				this._gone(from, this._host.closeDelayOf(this._host.activeTrigger()));
				return;
			}
		}
	}

	private _gone(from: BrnHoverSource, closeDelay: BrnMs): void {
		this._host.zone.run(() => {
			this._leave(from, closeDelay);
		});
	}

	private _listen(moved: (event: PointerEvent) => void, gone: () => void): void {
		this._stopBridge?.();
		const document = this._host.document;
		const move = (event: PointerEvent) => {
			if (event.pointerType !== 'touch') moved(event);
		};
		const leave = (event: PointerEvent) => {
			if (event.pointerType !== 'touch') gone();
		};
		this._host.zone.runOutsideAngular(() => {
			document.addEventListener('pointermove', move);
			document.documentElement.addEventListener('pointerleave', leave);
		});
		this._stopBridge = () => {
			document.removeEventListener('pointermove', move);
			document.documentElement.removeEventListener('pointerleave', leave);
			this._stopBridge = null;
		};
	}
}
