import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ProvidedTooltips, hover, settle, shown, unhover } from './brn-tooltip-provider-testing.test';

describe('BrnTooltipProvider', () => {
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

	describe('delay', () => {
		it('waits for the delay of the provider before showing the tooltip [tt-92]', async () => {
			host.delay.set(1000);
			await settle(fixture);
			hover('One');
			await settle(fixture);
			expect(shown('One')).toBe(false);
			await settle(fixture, 700);
			expect(shown('One')).toBe(false);
			await settle(fixture, 400);
			expect(shown('One')).toBe(true);
		});

		it('opens at once with a provider delay of 0 [tt-93]', async () => {
			host.delay.set(0);
			await settle(fixture);
			hover('One');
			await settle(fixture);
			expect(shown('One')).toBe(true);
		});

		it('uses the delay of the trigger over the delay of the provider [tt-94]', async () => {
			host.delay.set(10);
			host.triggerDelay.set(300);
			await settle(fixture);
			hover('One');
			await settle(fixture, 150);
			expect(shown('One')).toBe(false);
			await settle(fixture, 250);
			expect(shown('One')).toBe(true);
		});
	});

	describe('closeDelay', () => {
		it('waits for the closeDelay of the provider before hiding the tooltip [tt-95]', async () => {
			host.closeDelay.set(400);
			await settle(fixture);
			hover('One');
			await settle(fixture, 150);
			expect(shown('One')).toBe(true);

			unhover('One');
			await settle(fixture, 200);
			expect(shown('One')).toBe(true);
			await settle(fixture, 350);
			expect(shown('One')).toBe(false);
		});

		it('uses the latest closeDelay after the provider input changes [tt-96]', async () => {
			host.closeDelay.set(200);
			await settle(fixture);
			hover('One');
			await settle(fixture, 150);
			expect(shown('One')).toBe(true);

			host.closeDelay.set(700);
			await settle(fixture);
			unhover('One');
			await settle(fixture, 400);
			expect(shown('One')).toBe(true);
			await settle(fixture, 450);
			expect(shown('One')).toBe(false);
		});
	});
});
