import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

/** What a parser makes of one arg's text from the URL: the value, or what it expected instead. */
export type TestArgResult<V> =
	{ readonly ok: true; readonly value: V } | { readonly ok: false; readonly expected: string };

/** Reads one arg from its text in the URL. */
export type TestArgParser<V> = (text: string) => TestArgResult<V>;

/**
 * The args a page takes from the URL, by field name. Each parser has to produce a value of its
 * field's type, so a parser that would put the wrong kind of value into a field does not compile.
 */
export type TestArgParsers<P> = { readonly [K in keyof P]?: TestArgParser<P[K]> };

const accept = <V>(value: V): TestArgResult<V> => ({ ok: true, value });
const reject = (expected: string): { readonly ok: false; readonly expected: string } => ({ ok: false, expected });

/** Any text. */
export const textArg: TestArgParser<string> = (text) => accept(text);

/** `true` or `false`. */
export const booleanArg: TestArgParser<boolean> = (text) =>
	text === 'true' ? accept(true) : text === 'false' ? accept(false) : reject('true or false');

/** A finite number. */
export const numberArg: TestArgParser<number> = (text) => {
	const value = Number(text);
	return text.trim() !== '' && Number.isFinite(value) ? accept(value) : reject('a number');
};

/** One of the given values, written as it is (`manual`, `2`). */
export function oneOf<const V extends string | number>(...values: readonly V[]): TestArgParser<V> {
	return (text) => {
		const found = values.find((value) => String(value) === text);
		return found === undefined ? reject(`one of ${values.join(', ')}`) : accept(found);
	};
}

/** `!undefined`, or what `parser` reads. */
export function optional<V>(parser: TestArgParser<V>): TestArgParser<V | undefined> {
	return (text) => (text === '!undefined' ? accept(undefined) : parser(text));
}

/** `!null`, or what `parser` reads. */
export function nullable<V>(parser: TestArgParser<V>): TestArgParser<V | null> {
	return (text) => (text === '!null' ? accept(null) : parser(text));
}

/**
 * Lets a test override a page's args from the address bar, in the format the old Storybook URLs
 * used: `?args=disabled:true;value:apple`. Only the fields `parsers` lists can be set, and only to
 * a value their parser accepts: a key the page does not take, or a value that does not fit the
 * field, throws, because a test that sets something the page ignores would pass without testing it.
 *
 * Pass the page class as `P` (`applyTestArgs<MyPage>(this, ...)`): inside the class `this` is the
 * polymorphic `this` type, whose field types TypeScript does not resolve. The fields have to be
 * public, since `keyof` sees only public members.
 */
export function applyTestArgs<P extends object>(page: P, parsers: TestArgParsers<P>): void {
	const raw = inject(ActivatedRoute).snapshot.queryParamMap.get('args');
	if (!raw) return;

	for (const pair of raw.split(';')) {
		const separator = pair.indexOf(':');
		if (separator < 1) continue;
		const key = pair.slice(0, separator);
		if (!isArgKey(parsers, key)) {
			const takes = Object.keys(parsers).join(', ') || 'none';
			throw new Error(`Test page does not take the arg "${key}". It takes: ${takes}.`);
		}
		setArg(page, key, parsers[key], pair.slice(separator + 1));
	}
}

function isArgKey<P>(parsers: TestArgParsers<P>, key: string): key is keyof P & string {
	return Object.hasOwn(parsers, key);
}

function setArg<P, K extends keyof P & string>(
	page: P,
	key: K,
	parser: TestArgParser<P[K]> | undefined,
	text: string,
): void {
	if (parser === undefined) return;
	const result = parser(text);
	if (!result.ok) throw new Error(`The test arg "${key}" takes ${result.expected}, not "${text}".`);
	page[key] = result.value;
}
