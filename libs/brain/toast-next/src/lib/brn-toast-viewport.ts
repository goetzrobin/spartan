import { computed, Directive, ElementRef, inject } from '@angular/core';
import { brnFocusStaysInside } from '@spartan-ng/brain/core';
import { injectBrnToastProvider } from './brn-toast-provider';
import type { BrnToastPressFocus } from './model/brn-toast-focus';

@Directive({
	selector: '[brnToastViewport],brn-toast-viewport',
	exportAs: 'brnToastViewport',
	host: {
		role: 'region',
		tabindex: '-1',
		'aria-live': 'polite',
		'aria-atomic': 'false',
		'aria-relevant': 'additions text',
		'[attr.aria-label]': 'ariaLabel',
		'[attr.data-brn-toast-viewport]': '_provider.ownerId',
		'[attr.data-expanded]': '_provider.expanded() ? "" : null',
		'[style.--toast-frontmost-height]': '_frontmostHeight()',
		'(mouseenter)': '_pointerEntered()',
		'(mousemove)': '_pointerEntered()',
		'(mouseleave)': '_pointerLeft()',
		'(focusin)': '_focusEntered()',
		'(click)': '_focusEntered()',
		'(focusout)': '_focusLeft($event)',
		'(keydown)': '_keydown($event)',
		'(pointerdown)': '_pointerPressed($event)',
		'(document:pointerup)': '_documentPointerReleased($event)',
		'(document:pointercancel)': '_documentPointerReleased($event)',
		'(window:blur)': '_windowBlurred($event)',
		'(window:focus)': '_windowFocused($event)',
		'(document:keydown)': '_documentKeydown($event)',
		'(document:pointerdown)': '_documentPointerdown($event)',
	},
})
export class BrnToastViewport {
	protected readonly _provider = injectBrnToastProvider('BrnToastViewport');
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	public readonly ariaLabel = 'Notifications';

	protected readonly _frontmostHeight = computed(() => {
		const height = this._provider.toasts()[0]?.height ?? 0;
		return height > 0 ? `${height}px` : null;
	});

	protected _pointerEntered(): void {
		this._provider.send({ type: 'viewport-pointer-entered', at: this._provider.now() });
	}

	protected _pointerLeft(): void {
		this._provider.send({ type: 'viewport-pointer-left', at: this._provider.now() });
	}

	protected _focusEntered(): void {
		const active = this._element.ownerDocument.activeElement;
		if (!this._element.contains(active) || !(active?.matches(':focus-visible') ?? false)) return;
		this._provider.send({ type: 'viewport-focus-entered', at: this._provider.now() });
	}

	protected _focusLeft(event: FocusEvent): void {
		if (brnFocusStaysInside(this._element, event)) return;
		this._provider.send({ type: 'viewport-focus-left', at: this._provider.now() });
	}

	protected _pointerPressed(event: PointerEvent): void {
		this._provider.viewportPressed(this._pressFocus());
		if (event.pointerType !== 'touch') return;
		this._provider.send({ type: 'viewport-touch-started', at: this._provider.now() });
	}

	private _pressFocus(): BrnToastPressFocus<HTMLElement> {
		const active = this._element.ownerDocument.activeElement;
		if (this._element.contains(active)) {
			return (active?.matches(':focus-visible') ?? false) ? { kind: 'inside-visible' } : { kind: 'inside-pointer' };
		}
		return active instanceof HTMLElement ? { kind: 'outside', origin: active } : { kind: 'nowhere' };
	}

	protected _documentPointerReleased(event: PointerEvent): void {
		if (event.pointerType !== 'touch') return;
		this._provider.send({ type: 'touch-released', at: this._provider.now() });
	}

	protected _keydown(event: KeyboardEvent): void {
		if (event.defaultPrevented) return;
		const f6 = event.key === 'F6';
		if (f6) event.stopPropagation();
		const shiftTabOnViewport = event.key === 'Tab' && event.shiftKey && event.target === this._element;
		if ((f6 || shiftTabOnViewport) && this._provider.restoreFocus()) {
			event.preventDefault();
		}
	}

	protected _windowBlurred(event: FocusEvent): void {
		if (event.target !== this._element.ownerDocument.defaultView) return;
		this._provider.send({ type: 'window-blurred', at: this._provider.now() });
	}

	protected _windowFocused(event: Event): void {
		if (event instanceof FocusEvent && event.relatedTarget !== null) return;
		this._provider.send({ type: 'window-focused', at: this._provider.now() });
	}

	protected _documentKeydown(event: KeyboardEvent): void {
		if (event.key !== 'F6' || event.defaultPrevented || this._provider.empty()) return;
		event.preventDefault();
		const active = this._element.ownerDocument.activeElement;
		if (active instanceof HTMLElement) this._provider.enteredByF6(active);
		const options: FocusOptions & { readonly focusVisible: boolean } = { preventScroll: true, focusVisible: true };
		this._element.focus(options);
	}

	protected _documentPointerdown(event: PointerEvent): void {
		if (event.pointerType !== 'touch' || this._provider.empty()) return;
		if (event.target instanceof Node && this._element.contains(event.target)) return;
		this._provider.send({ type: 'outside-touched', at: this._provider.now() });
	}
}
