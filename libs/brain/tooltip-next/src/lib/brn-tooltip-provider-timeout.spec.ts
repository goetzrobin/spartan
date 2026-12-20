import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ProvidedTooltips, find, get, hover, settle, shown, unhover } from './brn-tooltip-provider-testing.test';

describe('BrnTooltipProvider timeout', () => {
	let fixture: ComponentFixture<ProvidedTooltips>;
	let host: ProvidedTooltips;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ProvidedTooltips);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	describe('timeout', () => {
		it('opens an adjacent tooltip instantly while the group is active [tt-97]', async () => {
			hover('One');
			await settle(fixture, 150);
			expect(shown('One')).toBe(true);

			unhover('One');
			hover('Two');
			await settle(fixture);
			expect(shown('Two')).toBe(true);
			expect(shown('One')).toBe(false);
		});

		it('respects a trigger delay over a provider delay of 0 outside the instant phase [tt-98]', async () => {
			host.delay.set(0);
			host.triggerDelay.set(200);
			await settle(fixture);
			hover('One');
			await settle(fixture, 100);
			expect(shown('One')).toBe(false);
			await settle(fixture, 200);
			expect(shown('One')).toBe(true);

			unhover('One');
			hover('Two');
			await settle(fixture);
			expect(shown('Two')).toBe(true);
			expect(shown('One')).toBe(false);

			unhover('Two');
			await settle(fixture, 550);
			hover('One');
			await settle(fixture, 100);
			expect(shown('One')).toBe(false);
			await settle(fixture, 200);
			expect(shown('One')).toBe(true);
		});

		it('requires the full delay again once the timeout of the provider elapses [tt-99]', async () => {
			hover('One');
			await settle(fixture, 150);
			expect(shown('One')).toBe(true);

			unhover('One');
			await settle(fixture, 550);
			hover('Two');
			await settle(fixture);
			expect(shown('Two')).toBe(false);
			await settle(fixture, 150);
			expect(shown('Two')).toBe(true);
		});

		it.each([
			{ name: 'zero', timeout: 0 },
			{ name: 'a shorter duration', timeout: 100 },
		])('applies the updated timeout when it changes to $name after closing [tt-203]', async ({ timeout }) => {
			hover('One');
			await settle(fixture, 150);
			expect(shown('One')).toBe(true);
			unhover('One');
			await settle(fixture);
			expect(shown('One')).toBe(false);

			host.timeout.set(timeout);
			await settle(fixture, timeout + 50);
			hover('Two');
			await settle(fixture);
			expect(shown('Two')).toBe(false);
			await settle(fixture, 150);
			expect(shown('Two')).toBe(true);
		});

		it('keeps the group active for the updated timeout after it increases [tt-204]', async () => {
			hover('One');
			await settle(fixture, 150);
			expect(shown('One')).toBe(true);
			unhover('One');
			await settle(fixture);
			expect(shown('One')).toBe(false);

			await settle(fixture, 200);
			host.timeout.set(1000);
			await settle(fixture, 700);
			expect(shown('Two')).toBe(false);
			hover('Two');
			await settle(fixture);
			expect(shown('Two')).toBe(true);
		});

		it('keeps the group active when a closed tooltip of the provider unmounts [tt-205]', async () => {
			host.names.set(['One', 'Two', 'Three']);
			await settle(fixture);
			hover('One');
			await settle(fixture, 150);
			expect(shown('One')).toBe(true);

			host.names.set(['One', 'Three']);
			await settle(fixture);
			unhover('One');
			hover('Three');
			await settle(fixture);
			expect(shown('Three')).toBe(true);
			expect(shown('One')).toBe(false);
		});

		it('waits for the opening delay when the active trigger unmounts [tt-208]', async () => {
			hover('One');
			await settle(fixture, 150);
			expect(get('One').hasAttribute('data-popup-open')).toBe(true);

			host.hiddenTrigger.set('One');
			await settle(fixture);
			expect(find('One')).toBeNull();
			hover('Two');
			await settle(fixture, 50);
			expect(get('Two').hasAttribute('data-popup-open')).toBe(false);
			await settle(fixture, 100);
			expect(get('Two').hasAttribute('data-popup-open')).toBe(true);
		});

		it.each([
			{ name: 'opens immediately', elapsed: 250, instant: true },
			{ name: 'waits for the delay', elapsed: 550, instant: false },
		])('$name $elapsed ms after the last closed tooltip of the provider unmounts [tt-202]', async (row) => {
			hover('One');
			await settle(fixture, 150);
			expect(shown('One')).toBe(true);
			unhover('One');
			await settle(fixture);
			expect(shown('One')).toBe(false);

			host.names.set(['Two']);
			await settle(fixture, row.elapsed);
			hover('Two');
			await settle(fixture);
			expect(shown('Two')).toBe(row.instant);
			await settle(fixture, 150);
			expect(shown('Two')).toBe(true);
		});

		it('marks a tooltip opened from an adjacent one in the provider as instant until the group resets [tt-206]', async () => {
			hover('One');
			await settle(fixture, 150);
			expect(get('popup-One').hasAttribute('data-instant')).toBe(false);

			unhover('One');
			hover('Two');
			await settle(fixture);
			expect(get('popup-Two').getAttribute('data-instant')).toBe('delay');

			unhover('Two');
			await settle(fixture, 550);
			hover('Two');
			await settle(fixture, 150);
			expect(get('popup-Two').hasAttribute('data-instant')).toBe(false);
		});
	});
});
