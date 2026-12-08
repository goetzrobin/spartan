import { ChangeDetectionStrategy, Component, PLATFORM_ID, provideZonelessChangeDetection, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnAvatarImports } from '../index';
import { FAR_AWAY, fire, hidden, NEVER_FETCHED, settle, within } from './brn-avatar-testing.test';

const DELAY = 150;

@Component({
	selector: 'brn-mock',
	imports: [BrnAvatarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-avatar>
			<span *brnAvatarFallback>fallback</span>
			<span brnAvatarFallback>fallback2</span>
		</brn-avatar>
	`,
})
class BrnMock {}

@Component({
	imports: [BrnAvatarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [style]="_farAway">
			<brn-avatar>
				<img brnAvatarImage loading="lazy" alt="" [src]="_never" />
				<span brnAvatarFallback id="bound" [delay]="delay()">AC</span>
				<span brnAvatarFallback id="attribute" delay="150">AC</span>
				<span brnAvatarFallback id="immediate" [delay]="0">AC</span>
				<span brnAvatarFallback id="endless" delay="Infinity">AC</span>
				<span brnAvatarFallback id="negative" [delay]="-5">AC</span>
			</brn-avatar>
		</div>
	`,
})
class Delayed {
	protected readonly _farAway = FAR_AWAY;
	protected readonly _never = NEVER_FETCHED;
	public readonly delay = signal<number | undefined>(DELAY);
}

function wait(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('BrnAvatarFallback', () => {
	it('should compile [old-av-12]', () => {
		const fixture = TestBed.overrideProvider(PLATFORM_ID, { useValue: 'browser' }).createComponent(BrnMock);
		expect(fixture.componentInstance).toBeTruthy();
	});
});

describe.each([
	['zone', []],
	['zoneless', [provideZonelessChangeDetection()]],
])('BrnAvatarFallback delay (%s)', (_name, providers) => {
	let fixture: ComponentFixture<Delayed>;
	let bound: HTMLElement;

	function render(delay: number | undefined): void {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(Delayed);
		fixture.componentInstance.delay.set(delay);
		fixture.detectChanges();
		bound = within(fixture, '#bound');
	}

	async function changeDelay(delay: number | undefined): Promise<void> {
		fixture.componentInstance.delay.set(delay);
		fixture.detectChanges();
		await fixture.whenStable();
	}

	it('shows the fallback when the delay has elapsed [av-5, ngav-9]', async () => {
		render(DELAY);
		expect(hidden(bound)).toBe(true);
		await wait(DELAY / 3);
		fixture.detectChanges();
		expect(hidden(bound)).toBe(true);
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(hidden(bound)).toBe(false);
		});
	});

	it('should render with a numeric delay attribute, and wait for it [ngav-7]', async () => {
		render(DELAY);
		const attribute = within(fixture, '#attribute');
		expect(attribute.textContent).toBe('AC');
		expect(hidden(attribute)).toBe(true);
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(hidden(attribute)).toBe(false);
		});
	});

	it('shows the fallback immediately when delay is 0 [av-6]', () => {
		render(DELAY);
		expect(hidden(within(fixture, '#immediate'))).toBe(false);
	});

	it('reads a delay that is not a finite number of milliseconds, or is below zero, as no delay [ng-av-10]', () => {
		render(DELAY);
		expect(hidden(within(fixture, '#endless'))).toBe(false);
		expect(hidden(within(fixture, '#negative'))).toBe(false);
	});

	it('shows the fallback when delay changes to 0 [av-7]', async () => {
		render(DELAY);
		expect(hidden(bound)).toBe(true);
		await changeDelay(0);
		expect(hidden(bound)).toBe(false);
	});

	it('keeps the fallback visible when delay changes from undefined to a number [av-8]', async () => {
		render(undefined);
		expect(hidden(bound)).toBe(false);
		await changeDelay(DELAY);
		expect(hidden(bound)).toBe(false);
	});

	it('keeps the fallback visible across a number -> undefined -> number delay change [av-9]', async () => {
		render(DELAY);
		expect(hidden(bound)).toBe(true);
		await changeDelay(undefined);
		expect(hidden(bound)).toBe(false);
		await changeDelay(DELAY);
		expect(hidden(bound)).toBe(false);
	});

	it('restarts the wait when the delay changes to another number before it elapsed [ng-av-5]', async () => {
		render(DELAY);
		await wait(DELAY / 2);
		await changeDelay(DELAY * 2);
		await wait(DELAY);
		fixture.detectChanges();
		expect(hidden(bound)).toBe(true);
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(hidden(bound)).toBe(false);
		});
	});

	it('stays hidden after the delay when the image has loaded meanwhile [ng-av-6]', async () => {
		render(DELAY);
		await settle(fixture);
		fire(within(fixture, 'img'), 'load');
		await wait(DELAY * 2);
		await settle(fixture);
		expect(hidden(bound)).toBe(true);
		expect(hidden(within(fixture, '#immediate'))).toBe(true);
	});
});
