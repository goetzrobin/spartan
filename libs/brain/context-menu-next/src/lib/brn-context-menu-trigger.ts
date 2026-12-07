import { DOCUMENT } from '@angular/common';
import {
	Directive,
	ElementRef,
	Injector,
	NgZone,
	type OnDestroy,
	booleanAttribute,
	computed,
	inject,
	input,
	signal,
} from '@angular/core';
import { BrnMenuState } from '@spartan-ng/brain/menu-next';
import { brnPointAnchor } from '@spartan-ng/brain/popover-next';
import {
	BRN_CONTEXT_MENU_IDLE,
	type BrnContextMenuGestureCommand,
	type BrnContextMenuGestureEvent,
	type BrnReleaseTarget,
	brnIsMacPlatform,
	nextBrnContextMenuGesture,
} from './model/brn-context-menu-gesture';
import { type BrnTouchPoint, brnInsideBox, brnIsContextMenuKey } from './model/brn-long-press';

interface BrnRelease {
	readonly over: BrnReleaseTarget;
	readonly item: HTMLElement | null;
}

interface BrnReleaseCause {
	readonly item: HTMLElement | null;
	readonly cause: MouseEvent;
}

const OUTSIDE: BrnRelease = { over: 'outside', item: null };

function releaseIn(menu: BrnMenuState, node: Node): BrnRelease | null {
	const item = menu.itemAt(node);
	if (item !== null) {
		return item.submenu() === null ? { over: 'item', item: item.element } : { over: 'submenu-trigger', item: null };
	}
	if (menu.content()?.contains(node) === true) return { over: 'menu', item: null };
	for (const entry of menu.items()) {
		const submenu = entry.submenu()?.state;
		const found = submenu?.popover.mounted() ? releaseIn(submenu, node) : null;
		if (found !== null) return found;
	}
	return null;
}

function platformOf(navigator: Navigator | undefined): string {
	const hints = (navigator as { readonly userAgentData?: { readonly platform: string } } | undefined)?.userAgentData;
	return hints?.platform ?? navigator?.platform ?? '';
}

@Directive({
	selector: '[brnContextMenuTrigger]',
	exportAs: 'brnContextMenuTrigger',
	host: {
		'[attr.data-popup-open]': '_menu.popover.isOpen() ? "" : null',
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

	protected readonly _menu = inject(BrnMenuState);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _document = inject(DOCUMENT);
	private readonly _injector = inject(Injector);
	private readonly _zone = inject(NgZone);
	private readonly _gesture = signal(BRN_CONTEXT_MENU_IDLE);
	private readonly _awaitingRelease = computed(() => this._gesture().kind === 'right-pressed');
	private readonly _mac = brnIsMacPlatform(platformOf(this._document.defaultView?.navigator));
	private readonly _stopListening: () => void;

	constructor() {
		this._menu.directionSource = () => this._element;
		const onContextMenu = (event: MouseEvent) => {
			this._onDocumentContextMenu(event);
		};
		const onMouseUp = (event: MouseEvent) => {
			this._onDocumentMouseUp(event);
		};
		this._zone.runOutsideAngular(() => {
			this._document.addEventListener('contextmenu', onContextMenu);
			this._document.addEventListener('mouseup', onMouseUp);
		});
		this._stopListening = () => {
			this._document.removeEventListener('contextmenu', onContextMenu);
			this._document.removeEventListener('mouseup', onMouseUp);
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
				source: keyboard ? 'keyboard' : 'pointer',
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

	private _onDocumentContextMenu(event: MouseEvent): void {
		const target = event.target;
		if (this.disabled() || !this._menu.popover.isOpen() || !(target instanceof Element)) return;
		if (!target.hasAttribute('data-brn-popover-backdrop')) return;
		event.preventDefault();
		const point = { x: event.clientX, y: event.clientY };
		if (!brnInsideBox(point, this._element.getBoundingClientRect())) return;
		this._zone.run(() => {
			this._send({ type: 'context-menu', point, at: event.timeStamp, source: 'pointer' }, target);
		});
	}

	private _onDocumentMouseUp(event: MouseEvent): void {
		if (!this._awaitingRelease()) return;
		const target = event.target;
		const release = target instanceof Node ? (releaseIn(this._menu, target) ?? OUTSIDE) : OUTSIDE;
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
	}

	private _send(
		event: BrnContextMenuGestureEvent,
		target: EventTarget | null,
		release: BrnReleaseCause | null = null,
	): void {
		const step = nextBrnContextMenuGesture(this._gesture(), event, {
			disabled: this.disabled(),
			mac: this._mac,
			open: this._menu.popover.isOpen(),
		});
		this._gesture.set(step.state);
		for (const command of step.commands) this._run(command, target, release);
	}

	private _run(
		command: BrnContextMenuGestureCommand,
		target: EventTarget | null,
		release: BrnReleaseCause | null,
	): void {
		switch (command.type) {
			case 'open-at-point': {
				this._openAt(command.point, command.size);
				return;
			}
			case 'open-at-target': {
				this._openAtElement(target);
				return;
			}
			case 'start-long-press': {
				setTimeout(() => {
					this._zone.run(() => {
						this._send({ type: 'long-press-elapsed', at: command.at }, null);
					});
				}, command.ms);
				return;
			}
			case 'activate-item': {
				if (release !== null && release.item !== null) this._activate(release.item, release.cause);
				return;
			}
			case 'cancel-open': {
				this._menu.popover.api.close();
				return;
			}
		}
	}

	private _activate(item: HTMLElement, cause: MouseEvent): void {
		item.focus({ preventScroll: true });
		item.dispatchEvent(
			new PointerEvent('click', {
				bubbles: true,
				cancelable: true,
				composed: true,
				detail: 1,
				pointerType: 'mouse',
				clientX: cause.clientX,
				clientY: cause.clientY,
				screenX: cause.screenX,
				screenY: cause.screenY,
				altKey: cause.altKey,
				ctrlKey: cause.ctrlKey,
				metaKey: cause.metaKey,
				shiftKey: cause.shiftKey,
				view: cause.view,
			}),
		);
	}

	private _fromKeyboard(event: MouseEvent): boolean {
		return !(event instanceof PointerEvent) || event.pointerType === '' || event.pointerId === -1;
	}

	private _openAtElement(target: EventTarget | null): void {
		const element = target instanceof HTMLElement ? target : this._element;
		this._menu.popover.parts.anchor.set(element);
		this._open('first');
	}

	private _openAt(point: BrnTouchPoint, size: number): void {
		this._menu.popover.parts.anchor.set(brnPointAnchor(point.x, point.y, size, this._element));
		this._open(null);
	}

	private _open(highlight: 'first' | null): void {
		const popover = this._menu.popover;
		if (popover.isOpen()) {
			if (highlight !== null) this._menu.move(highlight);
			return;
		}
		this._menu.highlightOnOpen(highlight);
		popover.send({ type: 'program-open', trigger: null });
		this._menu.highlightAfterRender(this._injector);
	}
}
