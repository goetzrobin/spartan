export function brnFormControlAutofilled(event: Event, kept: () => string, propose: (text: string) => void): void {
	const field = event.target;
	if (!(field instanceof HTMLInputElement)) return;
	propose(field.value);
	field.value = kept();
}
