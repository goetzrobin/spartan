import { brnInitialPaginationState, type BrnPaginationState } from './brn-pagination-model';
import {
	brnPaginationActivationKey,
	brnPaginationControlDisabled,
	brnPaginationControls,
	brnPaginationEdgeBlocked,
	brnPaginationEdgeTarget,
	brnPaginationFirstPage,
	brnPaginationFocusPlan,
	brnPaginationInRange,
	brnPaginationLastPage,
	brnPaginationMark,
	brnPaginationPageCount,
	brnParsePage,
	brnParsePageCount,
} from './brn-pagination-views';

describe('the pagination views', () => {
	it('reads the page count of a live pagination and none of a destroyed one', () => {
		expect(brnPaginationPageCount(brnInitialPaginationState(5))).toBe(5);
		const destroyed: BrnPaginationState<never> = { kind: 'destroyed' };
		expect(brnPaginationPageCount(destroyed)).toBe(0);
	});

	it('is on the first page at page 1 and below', () => {
		expect(brnPaginationFirstPage(1)).toBe(true);
		expect(brnPaginationFirstPage(0)).toBe(true);
		expect(brnPaginationFirstPage(2)).toBe(false);
	});

	it('is on the last page at the page count and above, and always without pages', () => {
		expect(brnPaginationLastPage(5, 5)).toBe(true);
		expect(brnPaginationLastPage(10, 5)).toBe(true);
		expect(brnPaginationLastPage(4, 5)).toBe(false);
		expect(brnPaginationLastPage(1, 0)).toBe(true);
	});

	it('takes only whole pages from 1 to the page count', () => {
		expect(brnPaginationInRange(1, 5)).toBe(true);
		expect(brnPaginationInRange(5, 5)).toBe(true);
		expect(brnPaginationInRange(0, 5)).toBe(false);
		expect(brnPaginationInRange(6, 5)).toBe(false);
		expect(brnPaginationInRange(2.5, 5)).toBe(false);
		expect(brnPaginationInRange(1, 0)).toBe(false);
	});

	it('points each edge control at its page', () => {
		expect(brnPaginationEdgeTarget('first', 3, 5)).toBe(1);
		expect(brnPaginationEdgeTarget('previous', 3, 5)).toBe(2);
		expect(brnPaginationEdgeTarget('next', 3, 5)).toBe(4);
		expect(brnPaginationEdgeTarget('last', 3, 5)).toBe(5);
	});

	it('blocks First and Previous on the first page, Next and Last on the last page', () => {
		expect(brnPaginationEdgeBlocked('first', 1, 5)).toBe(true);
		expect(brnPaginationEdgeBlocked('previous', 1, 5)).toBe(true);
		expect(brnPaginationEdgeBlocked('next', 1, 5)).toBe(false);
		expect(brnPaginationEdgeBlocked('last', 1, 5)).toBe(false);
		expect(brnPaginationEdgeBlocked('first', 5, 5)).toBe(false);
		expect(brnPaginationEdgeBlocked('next', 5, 5)).toBe(true);
		expect(brnPaginationEdgeBlocked('last', 5, 5)).toBe(true);
	});

	it('activates a control with Enter and Space only', () => {
		expect(brnPaginationActivationKey('Enter')).toBe(true);
		expect(brnPaginationActivationKey(' ')).toBe(true);
		expect(brnPaginationActivationKey('ArrowRight')).toBe(false);
		expect(brnPaginationActivationKey('Tab')).toBe(false);
	});

	it('lists the controls of a live pagination and none of a destroyed one', () => {
		const live: BrnPaginationState<string> = {
			kind: 'live',
			pageCount: 5,
			focus: { kind: 'outside' },
			controls: ['a', 'b'],
		};
		expect(brnPaginationControls(live)).toEqual(['a', 'b']);
		expect(brnPaginationControls<string>({ kind: 'destroyed' })).toEqual([]);
	});

	it('disables a control by its own input, by the pagination or at its end', () => {
		expect(brnPaginationControlDisabled(false, false, false)).toBe(false);
		expect(brnPaginationControlDisabled(true, false, false)).toBe(true);
		expect(brnPaginationControlDisabled(false, true, false)).toBe(true);
		expect(brnPaginationControlDisabled(false, false, true)).toBe(true);
	});

	it('moves focus only when nothing else took it and the focused control is gone or disabled', () => {
		const facts = {
			target: 'next',
			controls: ['previous', 'page-1', 'page-2', 'next'],
			focusIdle: true,
			available: (control: string) => control !== 'next',
			current: (control: string) => control === 'page-2',
		};
		expect(brnPaginationFocusPlan(facts)).toBe('page-2');
		expect(brnPaginationFocusPlan({ ...facts, focusIdle: false })).toBeNull();
		expect(brnPaginationFocusPlan({ ...facts, available: () => true })).toBeNull();
		expect(brnPaginationFocusPlan({ ...facts, controls: ['previous', 'page-1', 'page-2'] })).toBe('page-2');
		expect(brnPaginationFocusPlan({ ...facts, current: () => false })).toBe('previous');
		expect(brnPaginationFocusPlan({ ...facts, available: () => false })).toBeNull();
	});

	it('reads a page from a number or a string, and the first page from nothing or garbage', () => {
		expect(brnParsePage(3)).toBe(3);
		expect(brnParsePage('4')).toBe(4);
		expect(brnParsePage('0')).toBe(0);
		expect(brnParsePage(null)).toBe(1);
		expect(brnParsePage(undefined)).toBe(1);
		expect(brnParsePage('')).toBe(1);
		expect(brnParsePage('abc')).toBe(1);
	});

	it('reads the first page from a fraction', () => {
		expect(brnParsePage(2.5)).toBe(1);
		expect(brnParsePage('2.5')).toBe(1);
	});

	it('reads a page count, with no pages for nothing, a negative number or garbage', () => {
		expect(brnParsePageCount(5)).toBe(5);
		expect(brnParsePageCount('7')).toBe(7);
		expect(brnParsePageCount(-1)).toBe(0);
		expect(brnParsePageCount(undefined)).toBe(0);
		expect(brnParsePageCount('abc')).toBe(0);
	});

	it('reads no pages from a fractional page count', () => {
		expect(brnParsePageCount(2.5)).toBe(0);
		expect(brnParsePageCount('2.5')).toBe(0);
	});

	it('marks a present state with an empty attribute and removes an absent one', () => {
		expect(brnPaginationMark(true)).toBe('');
		expect(brnPaginationMark(false)).toBeNull();
	});
});
