/**
 * Narrowing helpers for specs. Under `noUncheckedIndexedAccess` an indexed read (`items[0]`) or a
 * lookup that can miss (`querySelector`, `Map.get`) is typed `T | undefined`. These helpers narrow
 * it to `T` and, when the value really is missing, fail right there with a message that names the
 * source, instead of a `TypeError` several lines later.
 */

/**
 * The item at `index` of `items`. Throws when there is none.
 *
 * @param source How the list was obtained, e.g. `getAllByRole('checkbox')`; quoted in the error.
 */
export function itemAt<T>(items: ArrayLike<T>, index: number, source: string): T {
	const item = items[index];
	if (item === undefined) {
		throw new Error(
			`No item at index ${index} of \`${source}\`, which has ${items.length}. ` +
				`The test expected at least ${index + 1} at this point. ` +
				`Fix: make the setup produce the missing item (render it in the fixture template, or run the ` +
				`step that adds it) before this line, or check \`${source}\`.`,
		);
	}
	return item;
}

/**
 * The first `count` items of `items`, as a tuple. Throws when there are fewer.
 *
 * @param source How the list was obtained, e.g. `getAllByRole('tab')`; quoted in the error.
 */
export function itemsOf<T, const N extends number>(items: ArrayLike<T>, count: N, source: string): Tuple<T, N> {
	if (items.length < count) {
		throw new Error(
			`\`${source}\` has ${items.length} items, fewer than ${count}. ` +
				`The test expected at least ${count} at this point. ` +
				`Fix: make the setup produce the missing items (render them in the fixture template, or run the ` +
				`step that adds them) before this line, or check \`${source}\`.`,
		);
	}
	const out: T[] = [];
	for (let index = 0; index < count; index++) out.push(itemAt(items, index, source));
	return out as Tuple<T, N>;
}

/**
 * `value`, narrowed to exclude `null` and `undefined`. Throws when it is either.
 *
 * @param source What the value is, e.g. `querySelector('[brnFieldError]')`; quoted in the error.
 */
export function required<T>(value: T | null | undefined, source: string): T {
	if (value === null || value === undefined) {
		throw new Error(
			`\`${source}\` is ${value}. The test expected it to be set at this point. ` +
				`Fix: make the fixture produce it before this line (render it, or run the step that creates it), ` +
				`or check \`${source}\`.`,
		);
	}
	return value;
}

/**
 * The first element under `root` matching `selector`. Throws when none does.
 */
export function query<E extends Element = HTMLElement>(root: ParentNode, selector: string): E {
	const element = root.querySelector<E>(selector);
	if (element === null) {
		throw new Error(
			`No element matches \`${selector}\` in the fixture. The test expected the fixture to render it. ` +
				`Fix: render that part (or run the step that shows it) before querying, or check the selector \`${selector}\`.`,
		);
	}
	return element;
}

type Tuple<T, N extends number, Acc extends readonly T[] = []> = number extends N
	? readonly T[]
	: Acc['length'] extends N
		? Acc
		: Tuple<T, N, [...Acc, T]>;
