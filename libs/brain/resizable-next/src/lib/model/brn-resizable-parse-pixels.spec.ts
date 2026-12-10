import { describe, expect, test } from 'vitest';
import { brnParsePixels } from './brn-resizable-numbers';

describe('parseNumericStyleValue', () => {
	test('should handle undefined styles [rrp-339]', () => {
		expect(brnParsePixels(null)).toBe(null);
	});

	test('should return numeric styles [rrp-340]', () => {
		expect(brnParsePixels(20)).toBe(20);
		expect(brnParsePixels(10.5)).toBe(10.5);
	});

	test('should parse string pixels styles [rrp-341]', () => {
		expect(brnParsePixels('20px')).toBe(20);
		expect(brnParsePixels('10.5px')).toBe(10.5);
	});

	test('should ignore string percentage styles [rrp-342]', () => {
		expect(brnParsePixels('100%')).toBe(null);
	});

	test('should ignore string relative styles [rrp-343]', () => {
		expect(brnParsePixels('1rem')).toBe(null);
		expect(brnParsePixels('1em')).toBe(null);
		expect(brnParsePixels('1vh')).toBe(null);
	});
});
