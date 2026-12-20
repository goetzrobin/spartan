const PRIMARY_BUTTON = 0;

export function brnIsPrimaryButton(button: number): boolean {
	return button === PRIMARY_BUTTON;
}

export function brnPrimaryButtonHeld(buttons: number): boolean {
	return buttons % 2 === 1;
}
