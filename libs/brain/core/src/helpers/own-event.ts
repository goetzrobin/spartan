const BRN_OWN_EVENT = 'brn';

export function brnOwnEvent(): Event {
	return new Event(BRN_OWN_EVENT);
}
