import { DOCUMENT } from '@angular/common';
import {
	DestroyRef,
	Directive,
	ElementRef,
	NgZone,
	type OnDestroy,
	booleanAttribute,
	computed,
	inject,
	input,
} from '@angular/core';
import { type BrnDecision, type BrnTimeCommand, BrnTimeExecutor, brnMs, brnProgram } from '@spartan-ng/brain/core';
import { BrnMenuStore } from '@spartan-ng/brain/menu-next';
import { BrnPopover, type BrnPressInput, brnDecisionOpens, brnPointAnchor } from '@spartan-ng/brain/popover-next';
import { BrnContextMenu } from './brn-context-menu';
import {
	BRN_RELEASE_OUTSIDE,
	type BrnReleaseCause,
	brnActivateItem,
	brnAreaElementAt,
	brnPlatformOf,
	brnPressedIn,
	brnReleaseIn,
} from './brn-context-menu-release-target';
import {
	BRN_CONTEXT_MENU_IDLE,
	BRN_RELEASE_CANCEL_MS,
	type BrnContextMenuGesture,
	type BrnContextMenuGestureCommand,
	type BrnContextMenuGestureEvent,
	type BrnContextMenuSource,
	brnIsMacPlatform,
	nextBrnContextMenuGesture,
} from './model/brn-context-menu-gesture';
import type { BrnContextMenuOpening } from './model/brn-context-menu-guard';
import { BRN_LONG_PRESS_MS, type BrnTouchPoint, brnInsideBox, brnIsContextMenuKey } from './model/brn-long-press';

export interface BrnContextMenuTriggerEvent {
	readonly gesture: BrnContextMenuGestureEvent;
	readonly target: EventTarget | null;
	readonly release: BrnReleaseCause | null;
}

export type BrnContextMenuTriggerOutsideEvent = never;

interface BrnGestureRun {
	readonly command: BrnContextMenuGestureCommand;
	readonly target: EventTarget | null;
	readonly release: BrnReleaseCause | null;
}

interface BrnLongPress {
	readonly at: number;
	readonly target: EventTarget | null;
}

type BrnLongPressTimer = BrnTimeCommand<BrnLongPress>;

const LONG_PRESS = brnMs(BRN_LONG_PRESS_MS);
const RELEASE_DELAY = brnMs(BRN_RELEASE_CANCEL_MS);
const AREA_INPUT: { readonly [Key in BrnContextMenuOpening]: BrnPressInput } = {
	'right-click': 'mouse',
	'long-press': 'touch',
	keyboard: 'keyboard',
};

@Directive({
	selector: '[brnContextMenuTrigger]',
	exportAs: 'brnContextMenuTrigger',
	host: {
		'[attr.data-popup-open]': '_popover.isOpen() ? "" : null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[style.-webkit-touch-callout]': '"none"',
		'(contextmenu)': 'onContextMenu($event)',
		'(keydown)': 'onKeyDown($event)',
		'(touchstart)': 'onTouchStart($event)',
		'(touchmove)': 'onTouchMove($event)',
		'(touchend)': 'onTouchEnd()',
		'(touchcancel)': 'onTouchEnd()',
	},
})
export class BrnContextMenuTrigger implements OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	private readonly _menu = inject(BrnMenuStore);
	protected readonly _popover = inject(BrnPopover);
	private readonly _contextMenu = inject(BrnContextMenu);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _document = inject(DOCUMENT);
	private readonly _zone = inject(NgZone);
	private readonly _time = new BrnTimeExecutor<BrnLongPressTimer>({
		destroyRef: inject(DestroyRef),
		zone: this._zone,
		finished: (ended) => {
			if (ended.outcome === 'completed') {
				this._send({ type: 'long-press-elapsed', at: ended.token.at }, ended.token.target);
			}
		},
	});
	private readonly _gesture = brnProgram<BrnContextMenuGesture, BrnContextMenuTriggerEvent, BrnGestureRun, BrnDecision>(
		{
			initial: BRN_CONTEXT_MENU_IDLE,
			update: (state, input) => {
				const step = nextBrnContextMenuGesture(state, input.gesture, {
					disabled: this.disabled(),
					mac: this._mac,
					open: this._popover.isOpen(),
					longPress: LONG_PRESS,
				});
				const runs = step.commands.map((command) => ({ command, target: input.target, release: input.release }));
				return { state: step.state, commands: runs, result: 'accepted' };
			},
			run: (run) => {
				this._run(run.command, run.target, run.release);
			},
		},
	);
	private readonly _awaitingRelease = computed(() => this._gesture.state().kind === 'right-pressed');
	private readonly _mac = brnIsMacPlatform(brnPlatformOf(this._document.defaultView?.navigator));
	private readonly _stopListening: () => void;

	constructor() {
		this._zone.runOutsideAngular(() => {
			this._document.addEventListener('contextmenu', this._onDocumentContextMenu);
			this._document.addEventListener('mouseup', this._onDocumentMouseUp);
		});
		this._stopListening = () => {
			this._document.removeEventListener('contextmenu', this._onDocumentContextMenu);
			this._document.removeEventListener('mouseup', this._onDocumentMouseUp);
		};
	}

	public ngOnDestroy(): void {
		this._stopListening();
		this._send({ type: 'destroyed' }, null);
	}

	protected onContextMenu(event: MouseEvent): void {
		if (this.disabled()) return;
		event.preventDefault();
		event.stopPropagation();
		const keyboard = event.button !== 2 && event.buttons === 0 && event.detail === 0 && this._fromKeyboard(event);
		this._send(
			{
				type: 'context-menu',
				point: { x: event.clientX, y: event.clientY },
				at: event.timeStamp,
				source: this._sourceOf(event.target, keyboard),
			},
			event.target,
		);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (this.disabled() || !brnIsContextMenuKey(event)) return;
		event.preventDefault();
		this._send({ type: 'menu-key', at: event.timeStamp }, event.target);
	}

	protected onTouchStart(event: TouchEvent): void {
		const touch = event.touches[0];
		this._send(
			{
				type: 'touch-start',
				point: { x: touch?.clientX ?? 0, y: touch?.clientY ?? 0 },
				at: event.timeStamp,
				touches: event.touches.length,
			},
			event.target,
		);
	}

	protected onTouchMove(event: TouchEvent): void {
		const touch = event.touches[0];
		this._send(
			{
				type: 'touch-move',
				point: { x: touch?.clientX ?? 0, y: touch?.clientY ?? 0 },
				touches: event.touches.length,
			},
			event.target,
		);
	}

	protected onTouchEnd(): void {
		this._send({ type: 'touch-end' }, null);
	}

	private readonly _onDocumentContextMenu = (event: MouseEvent): void => {
		const target = event.target;
		if (this.disabled() || !this._popover.isOpen() || !(target instanceof Element)) return;
		if (!target.hasAttribute('data-brn-popover-backdrop')) return;
		event.preventDefault();
		const point = { x: event.clientX, y: event.clientY };
		if (!brnInsideBox(point, this._element.getBoundingClientRect())) return;
		const under = brnAreaElementAt(this._document, this._element, point);
		this._zone.run(() => {
			this._send({ type: 'context-menu', point, at: event.timeStamp, source: 'pointer' }, under);
		});
	};

	private readonly _onDocumentMouseUp = (event: MouseEvent): void => {
		if (!this._awaitingRelease()) return;
		const target = event.target;
		const release =
			target instanceof Node ? (brnReleaseIn(this._menu, target) ?? BRN_RELEASE_OUTSIDE) : BRN_RELEASE_OUTSIDE;
		this._zone.run(() => {
			this._send(
				{
					type: 'mouse-up',
					point: { x: event.clientX, y: event.clientY },
					at: event.timeStamp,
					button: event.button,
					over: release.over,
				},
				target,
				{ item: release.item, cause: event },
			);
		});
	};

	private _send(
		event: BrnContextMenuGestureEvent,
		target: EventTarget | null,
		release: BrnReleaseCause | null = null,
	): void {
		this._gesture.send({ gesture: event, target, release });
	}

	private _run(
		command: BrnContextMenuGestureCommand,
		target: EventTarget | null,
		release: BrnReleaseCause | null,
	): void {
		switch (command.type) {
			case 'open-at-point': {
				this._openAt(command.point, command.size, command.by, target);
				return;
			}
			case 'open-at-target': {
				this._openAtElement(target);
				return;
			}
			case 'start-long-press': {
				this._time.run({ type: 'after-delay', delay: command.ms, token: { at: command.at, target } });
				return;
			}
			case 'activate-item': {
				if (release !== null && release.item !== null) brnActivateItem(release.item, release.cause);
				return;
			}
			case 'report-release': {
				const cause = release?.cause ?? null;
				if (command.place === 'outside') this._popover.send({ type: 'press-released-outside' }, cause);
				else this._popover.send({ type: 'press-released-inside' }, cause);
				return;
			}
		}
	}

	private _sourceOf(target: EventTarget | null, keyboard: boolean): BrnContextMenuSource {
		if (target instanceof Node && brnReleaseIn(this._menu, target) !== null) return 'menu';
		return keyboard ? 'keyboard' : 'pointer';
	}

	private _fromKeyboard(event: MouseEvent): boolean {
		return !(event instanceof PointerEvent) || event.pointerType === '' || event.pointerId === -1;
	}

	private _openAtElement(target: EventTarget | null): void {
		const element = target instanceof HTMLElement ? target : this._element;
		this._popover.parts.anchor.set(element);
		this._open('first', 'keyboard', target);
	}

	private _openAt(point: BrnTouchPoint, size: number, by: BrnContextMenuOpening, target: EventTarget | null): void {
		this._popover.parts.anchor.set(brnPointAnchor(point.x, point.y, size, this._element));
		this._open(this._contextMenu.pointerInitialFocus() === 'first-item' ? 'first' : null, by, target);
	}

	private _open(highlight: 'first' | null, by: BrnContextMenuOpening, target: EventTarget | null): void {
		this._contextMenu.send({ type: 'open-gesture', by });
		if (this._popover.isOpen()) {
			this._popover.send({ type: 'area-press', input: AREA_INPUT[by], releaseDelay: RELEASE_DELAY });
			if (highlight !== null) {
				this._menu.send({ type: 'key-moved', move: highlight, entries: this._menu.entries() });
			}
		} else {
			const before = this._popover.api.state();
			const decision = this._popover.send({ type: 'area-press', input: AREA_INPUT[by], releaseDelay: RELEASE_DELAY });
			if (brnDecisionOpens(before, decision)) {
				this._menu.send({ type: 'opening', highlight: highlight ?? 'none' });
			}
		}
		this._popover.send({ type: 'anchor-pressed', pressed: brnPressedIn(this._element, target) });
	}
}
