export const MARK = ' ~hlm';
export function fixed(classes: string): string {
	return classes + MARK;
}
export const arrow = (classes: string): string => classes + MARK;
export function twoLines(classes: string): string {
	const c = classes;
	return c + MARK;
}
export function tpl(classes: string): string {
	return `${classes} ~hlm`;
}
export function list(...classes: string[]): string {
	return classes.join(' ') + MARK;
}
export function listConcat(a: string, b = '', c = ''): string {
	return a + ' ' + b + ' ' + c + MARK;
}
export function typed<T extends string>(classes: T): string {
	return (classes as string) + MARK;
}
