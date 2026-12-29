import { userEvent } from 'vitest/browser';
import {
	closed,
	lit,
	litIs,
	openWithClick,
	option,
	press,
	pressOutside,
	renderNg,
} from './brn-select-ported-host.test';
import { settle } from './brn-select-testing.test';

function ringed(): string[] {
	return Array.from(document.querySelectorAll('[role="option"][data-focus-visible]')).map((item) =>
		(item.textContent ?? '').trim(),
	);
}

describe('ng-primitives keyboard focus ring on the options of the select', () => {
	it('should set data-focus-visible on the option the keyboard makes active [ngsel-87, nglb-69]', async () => {
		const fixture = await renderNg();
		await openWithClick(fixture);
		await userEvent.hover(option('Apple'));
		await litIs(fixture, 'Apple');
		expect(ringed()).toEqual([]);

		await press(fixture, '{ArrowDown}');

		await litIs(fixture, 'Banana');
		expect(option('Banana').getAttribute('data-focus-visible')).toBe('');
		expect(ringed()).toEqual(['Banana']);

		await pressOutside(fixture);
		await closed(fixture);
		expect(ringed()).toEqual([]);
	});

	it('should not set data-focus-visible on the option that is active when the select opens', async () => {
		const fixture = await renderNg((host) => host.value.set('Banana'));

		await openWithClick(fixture);

		expect(lit()).toBe('Banana');
		expect(ringed()).toEqual([]);
	});

	it('should clear data-focus-visible when the pointer makes another option active [ngsel-88, nglb-71]', async () => {
		const fixture = await renderNg();
		await openWithClick(fixture);
		await userEvent.hover(option('Apple'));
		await press(fixture, '{ArrowDown}');
		await litIs(fixture, 'Banana');
		expect(ringed()).toEqual(['Banana']);

		await userEvent.hover(option('Cherry'));

		await litIs(fixture, 'Cherry');
		expect(ringed()).toEqual([]);
	});

	it('should set data-focus-visible again on a keyboard move after the pointer [ngsel-89, nglb-72]', async () => {
		const fixture = await renderNg();
		await openWithClick(fixture);
		await userEvent.hover(option('Cherry'));
		await litIs(fixture, 'Cherry');
		expect(ringed()).toEqual([]);

		await press(fixture, '{ArrowUp}');

		await litIs(fixture, 'Banana');
		expect(ringed()).toEqual(['Banana']);
	});

	it('should move data-focus-visible with each keyboard move', async () => {
		const fixture = await renderNg();
		await openWithClick(fixture);
		await userEvent.hover(option('Apple'));
		await press(fixture, '{ArrowDown}');
		expect(ringed()).toEqual(['Banana']);

		await press(fixture, '{ArrowDown}');
		await settle(fixture);

		expect(ringed()).toEqual(['Cherry']);
	});
});
