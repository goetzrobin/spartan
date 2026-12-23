/**
 * Puts back the attributes a directive owns when another directive on the same element took them away.
 * Angular writes a host binding only when its value changes, so call it from `ngAfterViewChecked`.
 * An attribute given as `null` is left alone.
 */
export function brnKeepAttributes(element: HTMLElement, owned: Readonly<Record<string, string | null>>): void {
	for (const [name, value] of Object.entries(owned)) {
		if (value !== null && element.getAttribute(name) !== value) element.setAttribute(name, value);
	}
}
