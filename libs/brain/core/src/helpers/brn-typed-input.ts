export function brnTypedInput(event: Event): boolean {
	if (!(event instanceof InputEvent)) return false;
	return event.inputType !== '' && event.inputType !== 'insertReplacementText';
}
