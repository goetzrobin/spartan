import { scanTemplateTags } from './template-tags';

/** Each attribute as the offsets say it is written: the whole, the name and the value. */
const slices = (text: string) =>
	scanTemplateTags(text).map(({ attributes }) =>
		attributes.map(({ start, end, nameEnd, valueStart, value }) => [
			text.slice(start, end),
			text.slice(start, nameEnd),
			value === null ? null : text.slice(valueStart, valueStart + value.length),
			value,
		]),
	);

describe('scanTemplateTags', () => {
	it.each([
		['<p id=a>', [['id=a', 'id', 'a', 'a']]],
		['<p id=a/>', [['id=a', 'id', 'a', 'a']]],
		['<p id=a />', [['id=a', 'id', 'a', 'a']]],
		[
			'<p id = a [open]=isOpen() title="b c">',
			[
				['id = a', 'id', 'a', 'a'],
				['[open]=isOpen()', '[open]', 'isOpen()', 'isOpen()'],
				['title="b c"', 'title', 'b c', 'b c'],
			],
		],
		[
			`<p a='1' b = "2" c>`,
			[
				[`a='1'`, 'a', '1', '1'],
				['b = "2"', 'b', '2', '2'],
				['c', 'c', null, null],
			],
		],
	])('reads the attributes of %s, with their offsets', (text, attributes) => {
		expect(slices(text)).toEqual([attributes]);
	});

	it.each(['<p id=a"b">', '<a href=/a/b>'])('does not read %s, which is an error in Angular', (text) => {
		expect(scanTemplateTags(text)).toEqual([]);
	});

	it('reads the tags after an unquoted value', () => {
		expect(scanTemplateTags('<p id=a><b x=1/><i>').map(({ name }) => name)).toEqual(['p', 'b', 'i']);
	});
});
