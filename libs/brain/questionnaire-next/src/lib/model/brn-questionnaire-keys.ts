import type { BrnQuestionnaireShortcutMode, BrnQuestionnaireValue } from './brn-questionnaire-model';

const LETTERS = 26;
const NUMBERS = 9;
const CHAR_A = 65;

export function brnQuestionnaireHasValue(value: BrnQuestionnaireValue | null): boolean {
	if (value === null) return false;
	if (typeof value === 'string') return value.trim().length > 0;
	return value.some((entry) => entry.trim().length > 0);
}

export function brnQuestionnaireShortcutKeys(mode: BrnQuestionnaireShortcutMode | null): readonly string[] {
	if (mode === null) return [];
	switch (mode) {
		case 'letters': {
			return Array.from({ length: LETTERS }, (_, index) => String.fromCharCode(CHAR_A + index));
		}
		case 'numbers': {
			return Array.from({ length: NUMBERS }, (_, index) => String(index + 1));
		}
	}
}

export function brnQuestionnaireShortcutOfKey(key: string, mode: BrnQuestionnaireShortcutMode): string | null {
	const normalized = mode === 'letters' ? key.toUpperCase() : key;
	return brnQuestionnaireShortcutKeys(mode).includes(normalized) ? normalized : null;
}

export function brnQuestionnaireAnswerKeyShortcuts(shortcut: string | null, filled: boolean): string | null {
	return [shortcut, filled ? 'Enter' : null].filter((part) => part !== null).join(' ') || null;
}

export function brnQuestionnaireFormatProgress(template: string, current: number, total: number): string | null {
	if (total === 0) return null;
	return template.replaceAll('%current', String(current)).replaceAll('%total', String(total));
}
