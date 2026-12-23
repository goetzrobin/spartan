import { ElementRef, HOST_TAG_NAME, inject, Renderer2 } from '@angular/core';

const BUTTON_TAG = 'button';
const TYPE = 'type';

/**
 * Gives a native button the type `button` when its template gives it none, so that it does not submit the form around
 * it, as every button of Base UI. Call it in the constructor of a part. It writes once, before the bindings of the
 * user, so a type the user sets or binds always wins.
 */
export function brnDefaultButtonType(): void {
	const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	if (inject(HOST_TAG_NAME).toLowerCase() !== BUTTON_TAG || element.hasAttribute(TYPE)) return;
	inject(Renderer2).setAttribute(element, TYPE, BUTTON_TAG);
}
