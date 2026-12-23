import type { Tree } from '@nx/devkit';
import { codeOf2 } from '../healthcheck/utils/code-of-1x';

/** The pickers whose `min` and `max` became `minDate` and `maxDate`. 2.0 has only the last one, with `min` and `max`. */
const PICKERS_OF_1X = ['hlm-date-picker-multi', 'hlm-date-range-picker', 'hlm-month-year-picker'];
const PICKER_OF_BOTH = 'hlm-date-picker';

/** Finds the tags in a file whose `min` or `max` is the input of an early 1.x release. */
export function legacyMinMaxTags(tree: Tree): (file: string) => RegExp {
	const isCodeOf2 = codeOf2(tree);
	return (file) => {
		const pickers = isCodeOf2(file, 'date-picker') ? PICKERS_OF_1X : [...PICKERS_OF_1X, PICKER_OF_BOTH];
		return new RegExp(`<(?:${pickers.join('|')})(?=[\\s/>])[^>]*\\s(?:\\[(?:min|max)\\]|min|max)\\s*=[^>]*>`, 'g');
	};
}
