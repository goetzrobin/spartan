// Vendored from @nx/devkit's `src/utils/string-change` (MIT licensed). Imported here rather than from
// `@nx/devkit` because these helpers are not part of devkit's public entry point - they only live under
// the deep `@nx/devkit/src/utils/string-change` path. That path resolves fine inside this monorepo (the
// dev `@nx/devkit` has no `exports` map) but throws `Package subpath './src/utils/string-change' is not
// defined by "exports"` once the CLI is installed as a real dependency against a devkit that does declare
// `exports`. Vendoring the (tiny, stable) implementation keeps it working regardless of how the consumer's
// `@nx/devkit` is packaged.

export enum ChangeType {
	Delete = 'Delete',
	Insert = 'Insert',
}

export interface StringDeletion {
	type: ChangeType.Delete;
	/** Place in the original text to start deleting characters */
	start: number;
	/** Number of characters to delete */
	length: number;
}

export interface StringInsertion {
	type: ChangeType.Insert;
	/** Text to insert into the original text */
	text: string;
	/** Place in the original text to insert new text */
	index: number;
}

/** A change to be made to a string */
export type StringChange = StringInsertion | StringDeletion;

/**
 * Applies a list of changes to a string's original value.
 *
 * This is useful when working with ASTs.
 */
export function applyChangesToString(text: string, changes: StringChange[]): string {
	assertChangesValid(changes);

	const sortedChanges = changes.sort((a, b) => {
		const diff = getChangeIndex(a) - getChangeIndex(b);
		if (diff === 0) {
			if (a.type === b.type) {
				return 0;
			}
			// When at the same place, Insert before Delete
			return isStringInsertion(a) ? -1 : 1;
		}
		return diff;
	});

	let offset = 0;
	for (const change of sortedChanges) {
		const index = getChangeIndex(change) + offset;
		if (isStringInsertion(change)) {
			text = text.slice(0, index) + change.text + text.slice(index);
			offset += change.text.length;
		} else {
			text = text.slice(0, index) + text.slice(index + change.length);
			offset -= change.length;
		}
	}

	return text;
}

function assertChangesValid(changes: StringChange[]): void {
	for (const change of changes) {
		if (isStringInsertion(change)) {
			if (!Number.isInteger(change.index)) {
				throw new TypeError(
					`The index ${change.index} of a string change is not an integer. ` +
						'A change must name a place in the text and what to put there. ' +
						'Fix: pass an integer as `index`.',
				);
			}
			if (change.index < 0) {
				throw new Error(
					`The index ${change.index} of a string change is not a positive integer. ` +
						'A change must name a place in the text and what to put there. ' +
						'Fix: pass a positive integer as `index`.',
				);
			}
			if (typeof change.text !== 'string') {
				throw new Error(
					`The text ${change.text} of a string change is not a string. ` +
						'A change must name a place in the text and what to put there. ' +
						'Fix: pass a string as `text`.',
				);
			}
		} else {
			if (!Number.isInteger(change.start)) {
				throw new TypeError(
					`The start ${change.start} of a string change is not an integer. ` +
						'A change must name a place in the text and what to put there. ' +
						'Fix: pass an integer as `start`.',
				);
			}
			if (change.start < 0) {
				throw new Error(
					`The start ${change.start} of a string change is not a positive integer. ` +
						'A change must name a place in the text and what to put there. ' +
						'Fix: pass a positive integer as `start`.',
				);
			}
			if (!Number.isInteger(change.length)) {
				throw new TypeError(
					`The length ${change.length} of a string change is not an integer. ` +
						'A change must name a place in the text and what to put there. ' +
						'Fix: pass an integer as `length`.',
				);
			}
			if (change.length < 0) {
				throw new Error(
					`The length ${change.length} of a string change is not a positive integer. ` +
						'A change must name a place in the text and what to put there. ' +
						'Fix: pass a positive integer as `length`.',
				);
			}
		}
	}
}

function getChangeIndex(change: StringChange): number {
	return isStringInsertion(change) ? change.index : change.start;
}

function isStringInsertion(change: StringChange): change is StringInsertion {
	return change.type === ChangeType.Insert;
}
