export function brnNavigationMenuParentMessage(part: string, needs: string): string {
	return (
		`BrnNavigationMenu: ${part} must be placed inside an element with ${needs}. ` +
		'It reads its state from that element. ' +
		`Fix: wrap ${part} in an element with \`${needs}\`.`
	);
}

export function brnNavigationMenuParent<T>(parent: T | null, part: string, needs: string): T {
	if (parent !== null) return parent;
	throw new Error(brnNavigationMenuParentMessage(part, needs));
}
