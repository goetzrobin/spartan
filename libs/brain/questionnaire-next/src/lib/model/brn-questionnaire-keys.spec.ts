import { describe, expect, it } from 'vitest';
import {
	brnQuestionnaireHasValue,
	brnQuestionnaireShortcutKeys,
	brnQuestionnaireShortcutOfKey,
} from './brn-questionnaire-keys';

describe('brn-questionnaire keys', () => {
	it('maps shortcut modes to keys [old-qst-30]', () => {
		expect(brnQuestionnaireShortcutKeys('letters').slice(0, 3)).toEqual(['A', 'B', 'C']);
		expect(brnQuestionnaireShortcutKeys('numbers').slice(0, 3)).toEqual(['1', '2', '3']);
		expect(brnQuestionnaireShortcutKeys(null)).toEqual([]);
	});

	it('normalizes shortcut key lookup [old-qst-31]', () => {
		expect(brnQuestionnaireShortcutOfKey('b', 'letters')).toBe('B');
		expect(brnQuestionnaireShortcutOfKey('2', 'numbers')).toBe('2');
		expect(brnQuestionnaireShortcutOfKey('z', 'numbers')).toBeNull();
	});

	it('detects filled input values [old-qst-32]', () => {
		expect(brnQuestionnaireHasValue('ship')).toBe(true);
		expect(brnQuestionnaireHasValue('  ')).toBe(false);
		expect(brnQuestionnaireHasValue(['a', ''])).toBe(true);
		expect(brnQuestionnaireHasValue([])).toBe(false);
	});
});
