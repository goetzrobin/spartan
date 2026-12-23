import { ElementRef, inject, Renderer2 } from '@angular/core';

const BUTTON_TAG = 'button';
const TYPE = 'type';

/**
 * Gives a native button the type `button` when its template gives it none, so that it does not submit the form around
 * it, as Base UI does for each button it renders. Call it in the constructor of a part. It writes once, before the
 * bindings of the user, so a type the user sets or binds always wins. A binding that becomes null leaves no type.
 */
export function brnDefaultButtonType(): void {
	const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	// not HOST_TAG_NAME: it has another name for the element of a component made with createComponent
	if (element.localName !== BUTTON_TAG || element.hasAttribute(TYPE)) return;
	inject(Renderer2).setAttribute(element, TYPE, BUTTON_TAG);
}
