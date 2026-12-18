import { brnWrapIndex } from './sequence-index';

export const BRN_TYPEAHEAD_RESET_MS = 500;

export interface BrnTypeaheadState {
	readonly text: string;
	readonly from: number;
	readonly match: number;
	readonly at: number;
}

export interface BrnTypeaheadStep {
	readonly state: BrnTypeaheadState;
	readonly match: number;
}

export const BRN_TYPEAHEAD_IDLE: BrnTypeaheadState = { text: '', from: -1, match: -1, at: 0 };

export function brnIsTyping(state: BrnTypeaheadState, now: number, resetMs = BRN_TYPEAHEAD_RESET_MS): boolean {
	return state.text.length > 0 && now - state.at <= resetMs;
}

export function brnIsTypeaheadKey(event: {
	readonly key: string;
	readonly ctrlKey: boolean;
	readonly metaKey: boolean;
	readonly altKey: boolean;
	readonly altGraph: boolean;
}): boolean {
	if (event.key.length !== 1) return false;
	return event.altGraph || (!event.ctrlKey && !event.metaKey && !event.altKey);
}

function find(labels: readonly (string | null)[], text: string, start: number): number {
	const count = labels.length;
	if (count === 0) return -1;
	const wanted = text.toLocaleLowerCase();
	const first = brnWrapIndex(start, count);
	for (let offset = 0; offset < count; offset++) {
		const index = (first + offset) % count;
		if (labels[index]?.trim().toLocaleLowerCase().startsWith(wanted)) return index;
	}
	return -1;
}

function cyclesOnRepeat(labels: readonly (string | null)[]): boolean {
	return labels.every((label) => {
		const text = label?.trim().toLocaleLowerCase() ?? '';
		return text.length < 2 || text[0] !== text[1];
	});
}

export function brnTypeahead(
	previous: BrnTypeaheadState,
	key: string,
	now: number,
	labels: readonly (string | null)[],
	active: number,
	resetMs = BRN_TYPEAHEAD_RESET_MS,
): BrnTypeaheadStep {
	const typing = brnIsTyping(previous, now, resetMs);
	let text = typing ? previous.text : '';
	let from = typing ? previous.from : active;
	if (text === '' && key === ' ') return { state: BRN_TYPEAHEAD_IDLE, match: -1 };
	if (text === key && cyclesOnRepeat(labels)) {
		text = '';
		from = previous.match;
	}
	text += key;
	const match = find(labels, text, from + 1);
	if (match === -1) {
		return { state: key === ' ' ? { text, from, match: previous.match, at: now } : BRN_TYPEAHEAD_IDLE, match: -1 };
	}
	return { state: { text, from, match, at: now }, match };
}
