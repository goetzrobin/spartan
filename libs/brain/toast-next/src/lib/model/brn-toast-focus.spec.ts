import { describe, expect, it } from 'vitest';
import {
	BRN_TOAST_FOCUS_NONE,
	type BrnToastFocusEvent,
	brnToastFocusOrigin,
	brnToastFocusUpdate,
} from './brn-toast-focus';

const columns: Record<BrnToastFocusEvent<string>['type'], BrnToastFocusEvent<string>> = {
	'entered-by-f6': { type: 'entered-by-f6', origin: 'button' },
	'focus-left-viewport': { type: 'focus-left-viewport' },
};

describe('BrnToast focus transition table', () => {
	it('remembers the F6 origin from none or a visit, and forgets it once focus went back to it', () => {
		const visiting = brnToastFocusUpdate<string>(BRN_TOAST_FOCUS_NONE, { type: 'entered-by-f6', origin: 'input' });
		const table = [BRN_TOAST_FOCUS_NONE, visiting].map((state) =>
			Object.values(columns).map((event) => brnToastFocusOrigin(brnToastFocusUpdate(state, event))),
		);
		expect(table).toEqual([
			['button', null],
			['button', null],
		]);
	});
});
