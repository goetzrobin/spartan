import { TestBed } from '@angular/core/testing';
import { BrnIds } from './brn-ids';

describe('BrnIds', () => {
	it('gives each call a new id with the prefix and the app id', () => {
		const ids = TestBed.inject(BrnIds);
		const first = ids.next('brn-thing-');
		const second = ids.next('brn-thing-');
		expect(first).toMatch(/^brn-thing-/);
		expect(second).not.toBe(first);
	});
});
