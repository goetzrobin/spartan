const TAKES_FOCUS =
	'input, textarea, select, a[href], audio[controls], video[controls], ' +
	'[contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';
const KEPT_FROM_FOCUS = 'button, [tabindex="-1"]';
const ROLES_WITHOUT_FOCUS: readonly string[] = ['button', 'option'];
const ROLE_SEPARATOR = /[\t\n\f\r ]+/;

function roleOf(element: Element): string | null {
	const tokens = (element.getAttribute('role') ?? '').split(ROLE_SEPARATOR);
	return tokens.find((token) => token !== '') ?? null;
}

function actsWithoutFocus(element: Element): boolean {
	const role = roleOf(element);
	return element.matches('button') || (role !== null && ROLES_WITHOUT_FOCUS.includes(role));
}

function decidesFocus(element: Element): boolean {
	return element.matches(TAKES_FOCUS) || element.matches(KEPT_FROM_FOCUS) || actsWithoutFocus(element);
}

export function brnComboboxPressTakesFocus(event: MouseEvent, popup: HTMLElement): boolean {
	const path = event.composedPath();
	const end = path.indexOf(popup);
	const inside = end < 0 ? path : path.slice(0, end);
	const pressed = inside.find((target): target is Element => target instanceof Element && decidesFocus(target));
	return pressed !== undefined && pressed.matches(TAKES_FOCUS) && !actsWithoutFocus(pressed);
}
