export function brnDatePickerHolds(popup: Element | null, element: Element): boolean {
	if (popup === null) return false;
	if (popup.contains(element)) return true;
	const root = element.getRootNode();
	return root instanceof ShadowRoot && brnDatePickerHolds(popup, root.host);
}
