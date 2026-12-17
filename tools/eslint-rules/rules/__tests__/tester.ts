import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, it } from 'vitest';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

export const tester = new RuleTester({
	languageOptions: {
		parser: tseslint.parser as never,
		parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
	},
});

export function run(name: string, rule: unknown, tests: Parameters<RuleTester['run']>[2]): void {
	tester.run(name, rule as never, tests);
}

export function runTyped(
	name: string,
	rule: unknown,
	tsconfigRootDir: string,
	tests: Parameters<RuleTester['run']>[2],
): void {
	const typed = new RuleTester({
		languageOptions: {
			parser: tseslint.parser as never,
			parserOptions: {
				ecmaVersion: 'latest',
				sourceType: 'module',
				project: './tsconfig.json',
				tsconfigRootDir,
				// With CI=true typescript-eslint infers a single run and builds one program per tsconfig, so
				// every later case on the same filename would be checked against the first case's code.
				disallowAutomaticSingleRunInference: true,
			},
		},
	});
	typed.run(name, rule as never, tests);
}
