import type { Tree } from '@nx/devkit';
import { codeOf2 } from '../healthcheck/utils/code-of-1x';

/** The elements whose `id` became `inputId`, with the primitive that has `id` again in 2.0. The command input has not. */
const ELEMENTS: Record<string, string | null> = {
	'hlm-checkbox': 'checkbox',
	'hlm-switch': 'switch',
	'hlm-radio': 'radio-group',
	'hlm-command-input': null,
};

/** Finds the tags in a file whose `id` is the input of an early 1.x release. */
export function legacyIdTags(tree: Tree): (file: string) => RegExp {
	const isCodeOf2 = codeOf2(tree);
	return (file) => {
		const elements = Object.entries(ELEMENTS).filter(
			([, primitive]) => primitive === null || !isCodeOf2(file, primitive),
		);
		const names = elements.map(([element]) => element).join('|');
		return new RegExp(`<(?:${names})(?![\\w-])[^>]*(?:\\sid\\s*=|\\s\\[id\\]\\s*=|\\sbind-id\\s*=)[^>]*>`, 'g');
	};
}
