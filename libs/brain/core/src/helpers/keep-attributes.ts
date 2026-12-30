export function brnKeepAttributes(element: HTMLElement, owned: Readonly<Record<string, string | null>>): void {
	for (const [name, value] of Object.entries(owned)) {
		if (value !== null && element.getAttribute(name) !== value) element.setAttribute(name, value);
	}
}
