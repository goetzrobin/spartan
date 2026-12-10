export function brnNavigationMenuParentMessage(part: string, needs: string): string {
	return (
		`BrnNavigationMenu: ${part} must be placed inside an element with ${needs}. ` +
		'It reads its state from that element. ' +
		`Fix: wrap ${part} in an element with \`${needs}\`.`
	);
}
