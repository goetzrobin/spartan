import { describe, expect, test } from 'vitest';
import { brnParseSavedLayout } from './brn-resizable-resolution';

describe('brnParseSavedLayout', () => {
	test('nothing saved is absent', () => {
		expect(brnParseSavedLayout(null)).toEqual({ kind: 'absent' });
	});

	test('a layout object is a layout', () => {
		expect(brnParseSavedLayout('{"foo":40,"bar":60}')).toEqual({ kind: 'layout', layout: { foo: 40, bar: 60 } });
	});

	test.each(['not json {', '[40, 60]', 'null', '"text"', '{"foo":"wide","bar":60}', '{"foo":1e999}'])(
		'%s is corrupt and does not throw',
		(text) => {
			expect(brnParseSavedLayout(text)).toEqual({ kind: 'corrupt' });
		},
	);
});
