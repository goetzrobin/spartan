import { IMAGE_LOADER, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnAvatarImports } from '../index';
import {
	BROKEN_IMAGE,
	FAR_AWAY,
	fire,
	hidden,
	IMAGE,
	NEVER_FETCHED,
	settle,
	statusOf,
	within,
} from './brn-avatar-testing.test';

@Component({
	selector: 'brn-mock',
	imports: [BrnAvatarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-avatar id="empty" #avatar="brnAvatar">
			<p>empty {{ avatar.status() }}</p>
		</brn-avatar>
		<brn-avatar id="fallbackOnly">
			<span brnAvatarFallback #fallback="brnAvatarFallback">fallback</span>
		</brn-avatar>
		<brn-avatar id="noSrc">
			<img brnAvatarImage alt="Avatar image" />
			<span brnAvatarFallback>fallback</span>
		</brn-avatar>
		<brn-avatar id="good">
			<img brnAvatarImage [src]="_image" alt="Avatar image" />
			<span brnAvatarFallback>fallback</span>
		</brn-avatar>
		<brn-avatar id="error">
			<img brnAvatarImage [src]="_broken" alt="Broken avatar image" />
			<span brnAvatarFallback>fallback</span>
		</brn-avatar>
	`,
})
class Mock {
	protected readonly _image = IMAGE;
	protected readonly _broken = BROKEN_IMAGE;
}

@Component({
	selector: 'brn-optimized-mock',
	imports: [BrnAvatarImports, NgOptimizedImage],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-avatar id="optimized">
			<img
				brnAvatarImage
				ngSrc="/test-avatar.png"
				width="40"
				height="40"
				loading="eager"
				alt="Optimized avatar image"
			/>
			<span brnAvatarFallback>fallback</span>
		</brn-avatar>
	`,
})
class OptimizedMock {}

@Component({
	selector: 'brn-removable-mock',
	imports: [BrnAvatarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [style]="_farAway">
			<brn-avatar id="removable">
				@if (showImage()) {
					<img brnAvatarImage loading="lazy" [src]="src()" alt="Avatar image" />
				}
				<span brnAvatarFallback>fallback</span>
			</brn-avatar>
		</div>
	`,
})
class RemovableMock {
	protected readonly _farAway = FAR_AWAY;
	public readonly showImage = signal(true);
	public readonly src = signal<string>(NEVER_FETCHED);
}

@Component({
	selector: 'brn-two-images-mock',
	imports: [BrnAvatarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [style]="_farAway">
			<brn-avatar id="two">
				@if (showFirst()) {
					<img brnAvatarImage id="first" loading="lazy" alt="First" [src]="_never" />
				}
				<img brnAvatarImage id="second" loading="lazy" alt="Second" [src]="_never" />
				<span brnAvatarFallback>fallback</span>
			</brn-avatar>
		</div>
	`,
})
class TwoImagesMock {
	protected readonly _farAway = FAR_AWAY;
	protected readonly _never = NEVER_FETCHED;
	public readonly showFirst = signal(true);
}

describe.each([
	['zone', []],
	['zoneless', [provideZonelessChangeDetection()]],
])('BrnAvatar (%s)', (_name, providers) => {
	let fixture: ComponentFixture<Mock>;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers: [...providers, { provide: IMAGE_LOADER, useValue: () => IMAGE }] });
		fixture = TestBed.createComponent(Mock);
		await settle(fixture);
	});

	it('should compile [old-av-1]', () => {
		expect(fixture.componentInstance).toBeTruthy();
	});

	it('should render custom content [old-av-2, ngav-21, ngav-24]', () => {
		expect(within(fixture, '#empty p').textContent).toContain('empty');
	});

	it('should initially have idle status, readable through a template reference [ngav-22, ngav-23]', () => {
		expect(statusOf(within(fixture, '#empty'))).toBe('idle');
		expect(within(fixture, '#empty p').textContent).toBe('empty idle');
		expect(statusOf(within(fixture, '#fallbackOnly'))).toBe('idle');
	});

	it('should render the fallback when no image is provided [old-av-3, ngav-1, ngav-2, ngav-5, ngav-6, ngav-8]', () => {
		const fallback = within(fixture, '#fallbackOnly span');
		expect(fallback.textContent).toEqual('fallback');
		expect(hidden(fallback)).toBe(false);
	});

	it('should not set a display style on the host so caller classes can control visibility [old-av-4, ng-av-3]', () => {
		const avatar = within(fixture, '#fallbackOnly');
		expect(avatar.style.position).toEqual('relative');
		expect(avatar.style.display).toEqual('');
	});

	it('should render the fallback when the image has no src [old-av-5, ngav-18]', () => {
		const avatar = within(fixture, '#noSrc');
		expect(statusOf(avatar)).toEqual('error');
		expect(hidden(within(fixture, '#noSrc img'))).toBe(true);
		expect(hidden(within(fixture, '#noSrc span'))).toBe(false);
	});

	it('should show the image and hide the fallback once the image loads [old-av-6, av-2, av-11, av-20, ngav-10, ngav-16]', async () => {
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(statusOf(within(fixture, '#good'))).toEqual('loaded');
			expect(hidden(within(fixture, '#good img'))).toBe(false);
			expect(hidden(within(fixture, '#good span'))).toBe(true);
		});
	});

	it('should keep the fallback visible when the image fails to load [old-av-7, av-3, av-21, ngav-11, ngav-17]', async () => {
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(statusOf(within(fixture, '#error'))).toEqual('error');
		});
		expect(within(fixture, '#error img').isConnected).toBe(true);
		expect(hidden(within(fixture, '#error img'))).toBe(true);
		expect(hidden(within(fixture, '#error span'))).toBe(false);
	});

	it('should support NgOptimizedImage [old-av-8, ng-av-1]', async () => {
		const optimized = TestBed.createComponent(OptimizedMock);
		await settle(optimized);
		await vi.waitFor(() => {
			optimized.detectChanges();
			expect(statusOf(within(optimized, '#optimized'))).toEqual('loaded');
			expect(hidden(within(optimized, '#optimized span'))).toBe(true);
		});
	});

	describe('an image that is added, changed and removed', () => {
		let removable: ComponentFixture<RemovableMock>;
		let avatar: HTMLElement;

		beforeEach(async () => {
			removable = TestBed.createComponent(RemovableMock);
			await settle(removable);
			avatar = within(removable, '#removable');
		});

		it('keeps fallback visible and image hidden while the image is loading [av-10]', () => {
			expect(statusOf(avatar)).toEqual('loading');
			expect(hidden(within(removable, 'img'))).toBe(true);
			expect(hidden(within(removable, 'span'))).toBe(false);
		});

		it('should reset the status to idle when a loading image is removed [old-av-9, ng-av-2]', async () => {
			expect(statusOf(avatar)).toEqual('loading');
			removable.componentInstance.showImage.set(false);
			await settle(removable);
			expect(statusOf(avatar)).toEqual('idle');
			expect(hidden(within(removable, 'span'))).toBe(false);
		});

		it('should reset the status to idle when an errored image is removed [old-av-10, ng-av-2]', async () => {
			fire(within(removable, 'img'), 'error');
			await settle(removable);
			expect(statusOf(avatar)).toEqual('error');
			removable.componentInstance.showImage.set(false);
			await settle(removable);
			expect(statusOf(avatar)).toEqual('idle');
			expect(hidden(within(removable, 'span'))).toBe(false);
		});

		it('should reset the status to idle when a loaded image is removed, and show the fallback again [old-av-11, av-4]', async () => {
			fire(within(removable, 'img'), 'load');
			await settle(removable);
			expect(statusOf(avatar)).toEqual('loaded');
			expect(hidden(within(removable, 'span'))).toBe(true);
			removable.componentInstance.showImage.set(false);
			await settle(removable);
			expect(statusOf(avatar)).toEqual('idle');
			expect(removable.nativeElement.querySelector('img')).toBeNull();
			expect(hidden(within(removable, 'span'))).toBe(false);
		});

		it('should reflect status changes to the data-status attribute [ngav-25]', async () => {
			removable.componentInstance.showImage.set(false);
			await settle(removable);
			expect(statusOf(avatar)).toEqual('idle');
			removable.componentInstance.showImage.set(true);
			await settle(removable);
			expect(statusOf(avatar)).toEqual('loading');
			fire(within(removable, 'img'), 'load');
			await settle(removable);
			expect(statusOf(avatar)).toEqual('loaded');
			fire(within(removable, 'img'), 'error');
			await settle(removable);
			expect(statusOf(avatar)).toEqual('error');
		});

		it('should follow avatar status changes: hide on loaded, show again on error [ngav-12]', async () => {
			const fallback = within(removable, 'span');
			expect(hidden(fallback)).toBe(false);
			fire(within(removable, 'img'), 'load');
			await settle(removable);
			expect(hidden(fallback)).toBe(true);
			fire(within(removable, 'img'), 'error');
			await settle(removable);
			expect(hidden(fallback)).toBe(false);
		});
	});

	it('follows the image that reported last when an avatar holds two, and ignores the removal of the other [ng-av-9]', async () => {
		const two = TestBed.createComponent(TwoImagesMock);
		await settle(two);
		const avatar = within(two, '#two');
		const first = within(two, '#first');
		const second = within(two, '#second');

		fire(first, 'error');
		await settle(two);
		fire(second, 'load');
		await settle(two);
		expect(statusOf(avatar)).toEqual('loaded');
		expect(hidden(second)).toBe(false);
		expect(hidden(first)).toBe(true);
		expect(first.getAttribute('aria-hidden')).toBe('true');
		expect(first.hasAttribute('data-error')).toBe(false);

		two.componentInstance.showFirst.set(false);
		await settle(two);
		expect(statusOf(avatar)).toEqual('loaded');
		expect(hidden(second)).toBe(false);
		expect(hidden(within(two, 'span'))).toBe(true);
	});
});
