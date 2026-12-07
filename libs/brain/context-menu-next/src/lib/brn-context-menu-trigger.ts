import { DOCUMENT } from '@angular/common';
import {
	Directive,
	ElementRef,
	Injector,
	NgZone,
	type OnDestroy,
	booleanAttribute,
	inject,
	input,
} from '@angular/core';
import { BrnMenuState } from '@spartan-ng/brain/menu-next';
import { brnPointAnchor } from '@spartan-ng/brain/popover-next';
import {
	BRN_LONG_PRESS_MS,
	type BrnTouchPoint,
	brnInsideBox,
	brnIsContextMenuKey,
	brnLongPressMoved,
} from './model/brn-long-press';

const TOUCH_ANCHOR_SIZE = 10;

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
		'(touchend)': 'cancelLongPress()',
		'(touchcancel)': 'cancelLongPress()',
	},
})
export class BrnContextMenuTrigger implements OnDestroy {
	public readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

	protected readonly _menu = inject(BrnMenuState);
	private readonly _element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	private readonly _document = inject(DOCUMENT);
	private readonly _injector = inject(Injector);
	private readonly _zone = inject(NgZone);
	private _touch: BrnTouchPoint | null = null;
	private _timer: ReturnType<typeof setTimeout> | null = null;
	private _keyOpenedAt = -Infinity;
	private readonly _stopListening: () => void;

	constructor() {
		this._menu.directionSource = () => this._element;
		const listener = (event: MouseEvent) => {
			this._onDocumentContextMenu(event);
		};
		this._zone.runOutsideAngular(() => {
			this._document.addEventListener('contextmenu', listener);
		});
		this._stopListening = () => {
			this._document.removeEventListener('contextmenu', listener);
		};
	}

	ngOnDestroy(): void {
		this.cancelLongPress();
		this._stopListening();
	}

	protected onContextMenu(event: MouseEvent): void {
		if (this.disabled()) return;
		event.preventDefault();
		event.stopPropagation();
		if (performance.now() - this._keyOpenedAt < 500) return;
		this.cancelLongPress();
		if (event.button !== 2 && event.buttons === 0 && event.detail === 0 && this._fromKeyboard(event)) {
			this._openAtElement(event.target);
			return;
		}
		this._openAt({ x: event.clientX, y: event.clientY }, 0);
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (this.disabled() || !brnIsContextMenuKey(event)) return;
		event.preventDefault();
		this._keyOpenedAt = performance.now();
		this._openAtElement(event.target);
	}

	protected onTouchStart(event: TouchEvent): void {
		this.cancelLongPress();
		const touch = event.touches[0];
		if (this.disabled() || event.touches.length !== 1 || touch === undefined) return;
		const point = { x: touch.clientX, y: touch.clientY };
		this._touch = point;
		this._timer = setTimeout(() => {
			this._timer = null;
			this._touch = null;
			this._openAt(point, TOUCH_ANCHOR_SIZE);
		}, BRN_LONG_PRESS_MS);
	}

	protected onTouchMove(event: TouchEvent): void {
		const touch = event.touches[0];
		if (this._touch === null) return;
		if (event.touches.length !== 1 || touch === undefined) {
			this.cancelLongPress();
			return;
		}
		if (brnLongPressMoved(this._touch, { x: touch.clientX, y: touch.clientY })) this.cancelLongPress();
	}

	protected cancelLongPress(): void {
		if (this._timer !== null) clearTimeout(this._timer);
		this._timer = null;
		this._touch = null;
	}

	private _onDocumentContextMenu(event: MouseEvent): void {
		const target = event.target;
		if (this.disabled() || !this._menu.popover.isOpen() || !(target instanceof Element)) return;
		if (!target.hasAttribute('data-brn-popover-backdrop')) return;
		event.preventDefault();
		const point = { x: event.clientX, y: event.clientY };
		if (!brnInsideBox(point, this._element.getBoundingClientRect())) return;
		this._zone.run(() => {
			this._openAt(point, 0);
		});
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
		this._menu.requestOpen(highlight ?? 'none');
		popover.send({ type: 'program-open', trigger: null });
		this._menu.revealAfterRender(this._injector);
	}
}
