export function pressWithScreenReader(element: Element): void {
	const init = { bubbles: true, cancelable: true, pointerType: 'mouse', width: 1, height: 1, pressure: 0 };
	element.dispatchEvent(new PointerEvent('pointerdown', { ...init, detail: 0, buttons: 0 }));
	element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, detail: 0 }));
	element.dispatchEvent(new PointerEvent('pointerup', init));
	element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, detail: 0 }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
}
