import { type BrnInertLayer, brnInertWanted } from './brn-popover-page-state';

const page = document.createElement('div');
const first = page.appendChild(document.createElement('main'));
const second = page.appendChild(document.createElement('aside'));
const third = page.appendChild(document.createElement('footer'));

const lowest: BrnInertLayer = { depth: 0, outside: [first] };
const middle: BrnInertLayer = { depth: 1, outside: [first, second] };
const highest: BrnInertLayer = { depth: 2, outside: [first, second, third] };
const outsideTree: BrnInertLayer = { depth: Number.NEGATIVE_INFINITY, outside: [third] };

describe('brnInertWanted', () => {
	it.each<[string, readonly BrnInertLayer[], readonly Element[]]>([
		['no modal open', [], []],
		['one modal open', [lowest], [first]],
		['two opened in order', [lowest, middle], [first, second]],
		['three opened in order', [lowest, middle, highest], [first, second, third]],
		['the middle one closed', [lowest, highest], [first, second, third]],
		['the top one closed', [lowest, middle], [first, second]],
		['the top two closed', [lowest], [first]],
		['the lowest one closed', [middle, highest], [first, second, third]],
		['a lower modal blocking after a higher one', [middle, lowest], [first, second]],
		['a lower modal blocking last of three', [middle, highest, lowest], [first, second, third]],
		['a modal outside the tree blocking after one inside it', [lowest, outsideTree], [first]],
		['two modals at the same depth', [lowest, { depth: 0, outside: [second] }], [second]],
	])('makes inert what the top of the tree leaves outside: %s', (_, layers, inert) => {
		expect([...brnInertWanted(layers)]).toEqual(inert);
	});
});
