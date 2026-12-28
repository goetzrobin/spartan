export interface BrnDatePickerButtonAttributes {
	readonly disabled: boolean;
	readonly tabindex: string | null;
}

export function brnKeepDatePickerAttributes(
	element: HTMLElement,
	{ disabled, tabindex }: BrnDatePickerButtonAttributes,
): void {
	const kept = [
		['disabled', disabled ? '' : null],
		['data-disabled', disabled ? '' : null],
		['tabindex', tabindex],
	] as const;
	for (const [name, value] of kept) {
		if (value !== null && element.getAttribute(name) !== value) element.setAttribute(name, value);
	}
}
