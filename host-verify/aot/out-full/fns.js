export const MARK = ' ~hlm';
export function fixed(classes) {
	return classes + MARK;
}
export const arrow = (classes) => classes + MARK;
export function twoLines(classes) {
	const c = classes;
	return c + MARK;
}
export function tpl(classes) {
	return `${classes} ~hlm`;
}
export function list(...classes) {
	return classes.join(' ') + MARK;
}
export function listConcat(a, b = '', c = '') {
	return a + ' ' + b + ' ' + c + MARK;
}
export function typed(classes) {
	return classes + MARK;
}
