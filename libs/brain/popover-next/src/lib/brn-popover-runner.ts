import { DestroyRef, type Injector, NgZone } from '@angular/core';
import { brnMs } from '@spartan-ng/brain/core';
import type { BrnFinalFocus, BrnInitialFocus } from './brn-popover-api';
import type { BrnPopoverAnnouncement, BrnPopoverBehaviors } from './brn-popover-behavior';
import { BrnFocusMover } from './brn-popover-focus-mover';
import { BrnPageBlock } from './brn-popover-page-block';
import type { BrnPopoverViewportRef } from './brn-popover-registry';
import { type BrnTimeCommand, BrnTimeExecutor } from './brn-popover-time-executor';
import { type BrnPopoverDecision, brnDecisionCloses } from './model/brn-popover-decision';
import type {
	BrnHoverExitCommand,
	BrnHoverTimer,
	BrnPopoverCommand,
	BrnPopoverEvent,
	BrnTriggerId,
} from './model/brn-popover-model';
import {
	type BrnOverlayKind,
	type BrnOverlayMembership,
	type BrnOverlayOrigin,
	type BrnOverlayRegistration,
	type BrnOverlayTree,
	brnOutsidePressed,
	brnShadowRoots,
} from './overlay-tree/brn-overlay-tree';

type BrnHoverTimeout = Extract<BrnPopoverEvent, { type: 'timer-elapsed' }>;
type BrnHoverDelay = Extract<BrnTimeCommand<BrnHoverTimeout>, { type: 'after-delay' }>;
type BrnScrollFrame = Extract<BrnTimeCommand<(event: Event) => void>, { type: 'after-frame' }>;

type BrnOriginWatch = { kind: 'none' } | { kind: 'following'; stop: () => void };

type BrnTreePlace =
	| { kind: 'outside'; origin: BrnOverlayOrigin | null }
	| { kind: 'inside'; membership: BrnOverlayMembership; origin: BrnOriginWatch };

export interface BrnPopoverRunnerHost {
	readonly injector: Injector;
	readonly document: Document;
	readonly tree: BrnOverlayTree;
	content(): HTMLElement | null;
	triggerElement(trigger: BrnTriggerId | null): HTMLElement | null;
	activeTrigger(): BrnTriggerId | null;
	triggerElements(): readonly HTMLElement[];
	cutout(): HTMLElement | null;
	finalFocus(): BrnFinalFocus;
	initialFocus(): BrnInitialFocus;
	holdsFocus(): boolean;
	kind(): BrnOverlayKind;
	mountView(): void;
	unmountView(): void;
	startPositioning(): void;
	stopPositioning(): void;
	closesOnScroll(): boolean;
	emit(event: BrnPopoverEvent): BrnPopoverDecision;
	completeChange(open: boolean): void;
	announce(announcement: BrnPopoverAnnouncement): void;
	readonly behavior: Pick<BrnPopoverBehaviors, 'ownerChanged'>;
	viewport(): BrnPopoverViewportRef | null;
	hoverExit(command: BrnHoverExitCommand): void;
}

export class BrnPopoverRunner {
	private _tree: BrnTreePlace = { kind: 'outside', origin: null };
	private _unwatchScroll: (() => void) | null = null;
	private readonly _timers: Readonly<Record<BrnHoverTimer, BrnTimeExecutor<BrnHoverDelay>>>;
	private readonly _scrollFrame: BrnTimeExecutor<BrnScrollFrame>;

	private readonly _page: BrnPageBlock;
	private readonly _focus: BrnFocusMover;

	private readonly _registration: BrnOverlayRegistration = {
		elements: () => {
			const content = this._host.content();
			return content === null ? this._host.triggerElements() : [content, ...this._host.triggerElements()];
		},
		backdrop: () => this._page.backdrop,
		popup: () => this._host.content(),
		opener: () => {
			const trigger = this._host.activeTrigger();
			return trigger === null ? this._focus.beforeOpen() : this._host.triggerElement(trigger);
		},
		origin: () => this._origin(),
		holdsFocus: () => this._host.holdsFocus(),
		kind: () => this._host.kind(),
		roots: () => brnShadowRoots(this._host.content()),
		onOutsidePress: (press) => {
			this._host.emit({ type: 'outside-press', pressed: brnOutsidePressed(press) });
		},
		onEscape: () => (brnDecisionCloses(this._host.emit({ type: 'escape-key' })) ? 'dismissed' : 'kept'),
		onFocusOut: () => {
			this._host.emit({ type: 'focus-out' });
		},
	};

	constructor(private readonly _host: BrnPopoverRunnerHost) {
		const destroyRef = _host.injector.get(DestroyRef);
		const zone = _host.injector.get(NgZone);
		const timer = () =>
			new BrnTimeExecutor<BrnHoverDelay>({
				destroyRef,
				zone,
				finished: (elapsed) => {
					this._host.emit(elapsed.token);
				},
			});
		this._timers = { 'hover-open': timer(), 'hover-close': timer(), 'patient-click': timer() };
		this._scrollFrame = new BrnTimeExecutor<BrnScrollFrame>({
			destroyRef,
			zone,
			finished: (painted) => {
				zone.runOutsideAngular(() => {
					_host.document.addEventListener('scroll', painted.token, { capture: true, passive: true });
				});
			},
		});
		this._page = new BrnPageBlock(_host.document, _host.injector, () => _host.content());
		this._focus = new BrnFocusMover({
			injector: _host.injector,
			document: _host.document,
			content: () => _host.content(),
			triggerElement: (trigger) => _host.triggerElement(trigger),
			finalFocus: () => _host.finalFocus(),
			initialFocus: () => _host.initialFocus(),
			returnTarget: () => _host.tree.returnTarget(this._origin()),
			heldFocus: () => _host.tree.heldFocus(),
		});
	}

	public run(commands: readonly BrnPopoverCommand[]): void {
		for (const command of commands) this._runOne(command);
	}

	public defer(event: () => BrnPopoverEvent): void {
		queueMicrotask(() => {
			this._host.emit(event());
		});
	}

	private _runOne(command: BrnPopoverCommand): void {
		switch (command.type) {
			case 'remember-focus': {
				this._focus.remember();
				return;
			}
			case 'mount-view': {
				this._host.mountView();
				return;
			}
			case 'show-view': {
				this._setHidden(false);
				return;
			}
			case 'hide-view': {
				this._setHidden(true);
				return;
			}
			case 'unmount-view': {
				this._host.unmountView();
				return;
			}
			case 'remount-view': {
				this._host.unmountView();
				this._host.mountView();
				return;
			}
			case 'focus': {
				this._focus.run(command);
				return;
			}
			case 'focus-final': {
				this._focus.moveFinal(command.reason, command.trigger);
				return;
			}
			case 'lock-scroll': {
				this._page.lockScroll(command.when);
				return;
			}
			case 'unlock-scroll': {
				this._page.unlockScroll();
				return;
			}
			case 'show-backdrop': {
				this._page.showBackdrop(this._host.cutout() ?? this._host.triggerElement(command.cutout));
				return;
			}
			case 'hide-backdrop': {
				this._page.hideBackdrop();
				return;
			}
			case 'start-timer': {
				this._timers[command.timer].cancelAll();
				this._timers[command.timer].run({
					type: 'after-delay',
					delay: brnMs(command.ms),
					token: { type: 'timer-elapsed', timer: command.timer, trigger: command.trigger },
				});
				return;
			}
			case 'cancel-timer': {
				this._timers[command.timer].cancelAll();
				return;
			}
			case 'track-hover-exit':
			case 'stop-hover-exit-tracking': {
				this._host.hoverExit(command);
				return;
			}
			case 'make-outside-inert': {
				this._page.makeOutsideInert(() => this._depth());
				return;
			}
			case 'restore-outside': {
				this._page.restoreOutside();
				return;
			}
			case 'start-positioning': {
				this._host.startPositioning();
				this._watchScroll();
				return;
			}
			case 'stop-positioning': {
				this._host.stopPositioning();
				this._stopWatchingScroll();
				return;
			}
			case 'enter-tree': {
				this._enterTree();
				return;
			}
			case 'leave-tree': {
				this._leave();
				return;
			}
			case 'follow-origin': {
				this._followOrigin();
				return;
			}
			case 'emit-change-complete': {
				this._host.completeChange(command.open);
				return;
			}
			case 'announce-opened':
			case 'announce-closed':
			case 'announce-hidden': {
				this._host.announce(command);
				return;
			}
			case 'owner-changed': {
				this._host.behavior.ownerChanged(command.change);
				this._host.viewport()?.ownerChanged(command.change);
				return;
			}
			case 'payload-changed': {
				this._host.viewport()?.payloadChanged(command.trigger);
				return;
			}
		}
	}

	private _setHidden(hidden: boolean): void {
		const content = this._host.content();
		if (content !== null) content.hidden = hidden;
	}

	private _origin(): BrnOverlayOrigin | null {
		return this._tree.kind === 'inside' ? this._tree.membership.origin : this._tree.origin;
	}

	private _depth(): number {
		return this._tree.kind === 'inside' ? this._tree.membership.depth() : Number.NEGATIVE_INFINITY;
	}

	private _leave(): void {
		if (this._tree.kind === 'outside') return;
		this._stopFollowingOrigin();
		this._tree.membership.leave();
		this._tree = { kind: 'outside', origin: this._tree.membership.origin };
	}

	private _enterTree(): void {
		if (this._tree.kind === 'inside') return;
		this._tree = { kind: 'inside', membership: this._host.tree.register(this._registration), origin: { kind: 'none' } };
	}

	private _followOrigin(): void {
		const place = this._tree;
		const view = this._host.document.defaultView;
		if (place.kind === 'outside' || place.origin.kind === 'following' || view === null) return;
		const anchor = this._host.tree.lifetimeAnchor(place.membership.origin);
		if (anchor === null) return;
		const observer = new view.MutationObserver(() => {
			if (anchor.isConnected) return;
			this._stopFollowingOrigin();
			this._host.emit({ type: 'origin-removed' });
		});
		const roots = new Set<Node>([this._host.document, anchor.getRootNode()]);
		for (const root of roots) observer.observe(root, { childList: true, subtree: true });
		const stop = () => {
			observer.disconnect();
		};
		this._tree = { ...place, origin: { kind: 'following', stop } };
	}

	private _stopFollowingOrigin(): void {
		const place = this._tree;
		if (place.kind === 'outside' || place.origin.kind === 'none') return;
		place.origin.stop();
		this._tree = { ...place, origin: { kind: 'none' } };
	}

	private _watchScroll(): void {
		if (this._unwatchScroll !== null || !this._host.closesOnScroll()) return;
		const document = this._host.document;
		if (document.defaultView === null) return;
		const onScroll = (event: Event) => {
			const content = this._host.content();
			if (content !== null && event.target instanceof Node && content.contains(event.target)) return;
			this._stopWatchingScroll();
			this._host.emit({ type: 'scroll' });
		};
		this._scrollFrame.run({ type: 'after-frame', token: onScroll });
		this._unwatchScroll = () => {
			this._scrollFrame.cancel(onScroll);
			document.removeEventListener('scroll', onScroll, { capture: true });
		};
	}

	private _stopWatchingScroll(): void {
		this._unwatchScroll?.();
		this._unwatchScroll = null;
	}

	public destroy(): void {
		this._leave();
		this._stopWatchingScroll();
		this._page.destroy();
		for (const timer of Object.values(this._timers)) timer.cancelAll();
	}
}
