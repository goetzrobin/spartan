import { exportedNames, namesTakenFrom } from './module-names';

describe('exportedNames', () => {
	it('lists every kind of export, and nothing else', () => {
		const text = [
			'@Directive({}) export class A {}',
			'export abstract class B {}',
			'export const c = 1, { d, e: f, ...g } = x, [h, , i] = y;',
			'export function j() {}',
			'export type K = 1; export interface L {} export enum M {}',
			"export { n, o as p } from './o'; export * as q from './q';",
			'export namespace R {} export import S = R.x;',
			'const own = 1; class Own {} export default class Own2 {}',
		].join('\n');

		expect([...(exportedNames(text) ?? [])].join()).toBe('A,B,c,d,f,g,h,i,j,K,L,M,n,p,q,R,S,default');
	});

	it('does not know what a file exports that exports all of another one', () => {
		expect(exportedNames("export const a = 1; export * from './b';")).toBeNull();
	});
});

describe('namesTakenFrom', () => {
	it('lists the named imports and exports by the name they have there', () => {
		const text = [
			"import def, { a, type B, c as d } from './x';",
			"export { e as f } from './y';",
			"import * as g from './z'; import './s'; export * from './t'; export { own };",
			"// import { no } from './x';",
		].join('\n');

		expect(namesTakenFrom(text).map(({ from, name }) => `${from} ${name}`)).toEqual([
			'./x a',
			'./x B',
			'./x c',
			'./y e',
		]);
	});
});
