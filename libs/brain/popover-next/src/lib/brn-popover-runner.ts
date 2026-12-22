import { BrnPopoverCloseWatch } from './brn-popover-close-watch';
import { BrnFocusMover } from './brn-popover-focus-mover';
import { brnWatchOriginLoss } from './brn-popover-origin-watch';
import { BrnPageBlock } from './brn-popover-page-block';
import type { BrnPopoverRunnerHost } from './brn-popover-runner-host';
import { BrnPopoverScrollWatch } from './brn-popover-scroll-watch';
import { BrnPopoverTimers } from './brn-popover-timers';
import { brnRegisteredPressPolicy } from './model/brn-overlay-press-policy';
import { brnEscapeDecision } from './model/brn-popover-decision';
import type { BrnPopoverCommand, BrnPopoverEvent } from './model/brn-popover-model';
import { brnConfiguredModal } from './model/brn-popover-outside-press';
import { brnOutsidePressed } from './overlay-tree/brn-overlay-press';
import type {
	BrnOverlayMembership,
	BrnOverlayOrigin,
	BrnOverlayRegistration,
} from './overlay-tree/brn-overlay-registration';
import { brnShadowRoots } from './overlay-tree/brn-overlay-shadow-roots';

type BrnOriginWatch = { kind: 'none' } | { kind: 'following'; stop: () => void };

type BrnTreePlace =
	| { kind: 'outside'; origin: BrnOverlayOrigin | null }
	| { kind: 'inside'; membership: BrnOverlayMembership; origin: BrnOriginWatch };

export class BrnPopoverRunner {
	private _tree: BrnTreePlace = { kind: 'outside', origin: null };
	private readonly _timers: BrnPopoverTimers;
	private readonly _scroll: BrnPopoverScrollWatch;

	private readonly _page: BrnPageBlock;
	private readonly _focus: BrnFocusMover;
	private readonly _closeWatch: BrnPopoverCloseWatch;
	private readonly _size: BrnPopoverRunnerHost['size'];

	private readonly _registration: BrnOverlayRegistration = {
		elements: () => {
			const placed = this._host.placed();
			return placed === null ? this._host.insideElements() : [placed, ...this._host.insideElements()];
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
		takesOutsidePress: () => this._host.behavior.closeOnOutsidePress(),
		pressPolicy: () => {
			const state = this._host.state();
			if (state.kind !== 'open') return null;
			const cover = this._page.backdrop === null ? 'none' : 'backdrop';
			const component = this._host.behavior.outsidePress({ modal: brnConfiguredModal(state.modality), cover });
			return brnRegisteredPressPolicy(this._host.outsidePress(), component, cover);
		},
		watchesCloseRequests: () => this._closeWatch.armed(),
		onOutsidePress: (press, cause) => {
			this._host.emit({ type: 'outside-press', pressed: brnOutsidePressed(press), target: press.place }, cause);
		},
		onEscape: (cause) => brnEscapeDecision(this._host.emit({ type: 'escape-key' }, cause)),
		onFocusOut: (cause) => {
			this._host.emit({ type: 'focus-out' }, cause);
		},
	};

	constructor(private readonly _host: BrnPopoverRunnerHost) {
		this._timers = new BrnPopoverTimers(_host);
		this._scroll = new BrnPopoverScrollWatch(_host);
		this._closeWatch = new BrnPopoverCloseWatch(_host);
		this._size = _host.size;
		this._page = new BrnPageBlock(_host.document, _host.injector, () => _host.placed());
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
			this._host.emit(event(), null);
		});
	}

	private _runOne(command: BrnPopoverCommand): void {
		switch (command.type) {
			case 'remember-focus': {
				this._focus.remember();
				return;
			}
			case 'remember-pressed': {
				this._focus.rememberPressed(command.pressed);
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
				this._focus.moveFinal(command);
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
				this._timers.start(command);
				return;
			}
			case 'cancel-timer': {
				this._timers.cancel(command.timer);
				return;
			}
			case 'track-hover-exit':
			case 'track-nested-exit':
			case 'track-nested-return':
			case 'stop-nested-return':
			case 'stop-hover-exit-tracking': {
				this._host.hoverExit(command);
				this._host.behavior.hoverExit(command);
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
				this._scroll.watch();
				return;
			}
			case 'stop-positioning': {
				this._host.stopPositioning();
				this._scroll.stop();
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
			case 'cancel-focus-frame': {
				this._focus.cancelFrames();
				return;
			}
			case 'release-children': {
				this._host.nesting.run(command);
				return;
			}
			case 'bubble': {
				return;
			}
			case 'follow-origin': {
				this._followOrigin();
				return;
			}
			case 'emit-change-complete': {
				this._host.reports.complete(command.open);
				return;
			}
			case 'withdraw-report': {
				this._host.reports.withdraw();
				return;
			}
			case 'complete-after-render':
			case 'report-after-render': {
				this._host.reports.owe(command);
				return;
			}
			case 'announce-mounted': {
				this._host.behavior.mounted();
				return;
			}
			case 'announce-opened':
			case 'announce-closed':
			case 'announce-hidden':
			case 'announce-positioned': {
				this._host.behavior.announced(command);
				return;
			}
			case 'owner-changed': {
				this._host.behavior.ownerChanged(command.change);
				this._host.viewport()?.ownerChanged(command.change);
				this._size.ownerChanged(command.change);
				return;
			}
			case 'payload-changed': {
				this._host.viewport()?.payloadChanged(command.trigger);
				this._size.send({ type: 'payload-changed' });
				return;
			}
		}
	}

	private _setHidden(hidden: boolean): void {
		const placed = this._host.placed();
		if (placed !== null) placed.hidden = hidden;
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
		this._closeWatch.left();
		this._tree = { kind: 'outside', origin: this._tree.membership.origin };
	}

	private _enterTree(): void {
		if (this._tree.kind === 'inside') return;
		this._tree = { kind: 'inside', membership: this._host.tree.register(this._registration), origin: { kind: 'none' } };
		this._closeWatch.entered();
	}

	private _followOrigin(): void {
		const place = this._tree;
		const view = this._host.document.defaultView;
		if (place.kind === 'outside' || place.origin.kind === 'following' || view === null) return;
		const anchor = this._host.tree.lifetimeAnchor(place.membership.origin);
		if (anchor === null) return;
		const stop = brnWatchOriginLoss(view, this._host.document, anchor, () => {
			this._stopFollowingOrigin();
			this._host.emit({ type: 'origin-removed' }, null);
		});
		this._tree = { ...place, origin: { kind: 'following', stop } };
	}

	private _stopFollowingOrigin(): void {
		const place = this._tree;
		if (place.kind === 'outside' || place.origin.kind === 'none') return;
		place.origin.stop();
		this._tree = { ...place, origin: { kind: 'none' } };
	}

	public destroy(): void {
		this._host.reports.destroy();
		this._leave();
		this._scroll.stop();
		this._page.destroy();
		this._timers.cancelAll();
	}
}
