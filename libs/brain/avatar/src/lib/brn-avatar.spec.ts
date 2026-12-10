import { IMAGE_LOADER, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnAvatar } from './brn-avatar';
import { BrnAvatarFallback } from './fallback/brn-avatar-fallback';
import { BrnAvatarImage } from './image/brn-avatar-image';

const IMAGE =
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAApgAAAKYB3X3/OAAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAANCSURBVEiJtZZPbBtFFMZ/M7ubXdtdb1xSFyeilBapySVU8h8OoFaooFSqiihIVIpQBKci6KEg9Q6H9kovIHoCIVQJJCKE1ENFjnAgcaSGC6rEnxBwA04Tx43t2FnvDAfjkNibxgHxnWb2e/u992bee7tCa00YFsffekFY+nUzFtjW0LrvjRXrCDIAaPLlW0nHL0SsZtVoaF98mLrx3pdhOqLtYPHChahZcYYO7KvPFxvRl5XPp1sN3adWiD1ZAqD6XYK1b/dvE5IWryTt2udLFedwc1+9kLp+vbbpoDh+6TklxBeAi9TL0taeWpdmZzQDry0AcO+jQ12RyohqqoYoo8RDwJrU+qXkjWtfi8Xxt58BdQuwQs9qC/afLwCw8tnQbqYAPsgxE1S6F3EAIXux2oQFKm0ihMsOF71dHYx+f3NND68ghCu1YIoePPQN1pGRABkJ6Bus96CutRZMydTl+TvuiRW1m3n0eDl0vRPcEysqdXn+jsQPsrHMquGeXEaY4Yk4wxWcY5V/9scqOMOVUFthatyTy8QyqwZ+kDURKoMWxNKr2EeqVKcTNOajqKoBgOE28U4tdQl5p5bwCw7BWquaZSzAPlwjlithJtp3pTImSqQRrb2Z8PHGigD4RZuNX6JYj6wj7O4TFLbCO/Mn/m8R+h6rYSUb3ekokRY6f/YukArN979jcW+V/S8g0eT/N3VN3kTqWbQ428m9/8k0P/1aIhF36PccEl6EhOcAUCrXKZXXWS3XKd2vc/TRBG9O5ELC17MmWubD2nKhUKZa26Ba2+D3P+4/MNCFwg59oWVeYhkzgN/JDR8deKBoD7Y+ljEjGZ0sosXVTvbc6RHirr2reNy1OXd6pJsQ+gqjk8VWFYmHrwBzW/n+uMPFiRwHB2I7ih8ciHFxIkd/3Omk5tCDV1t+2nNu5sxxpDFNx+huNhVT3/zMDz8usXC3ddaHBj1GHj/As08fwTS7Kt1HBTmyN29vdwAw+/wbwLVOJ3uAD1wi/dUH7Qei66PfyuRj4Ik9is+hglfbkbfR3cnZm7chlUWLdwmprtCohX4HUtlOcQjLYCu+fzGJH2QRKvP3UNz8bWk1qMxjGTOMThZ3kvgLI5AzFfo379UAAAAASUVORK5CYII=';

@Component({
	selector: 'brn-mock',
	imports: [BrnAvatarImage, BrnAvatarFallback, BrnAvatar],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-avatar id="empty">
			<p>empty</p>
		</brn-avatar>
		<brn-avatar id="fallbackOnly">
			<span brnAvatarFallback>fallback</span>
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
			<img brnAvatarImage src="data:image/png;base64,invalid" alt="Broken avatar image" />
			<span brnAvatarFallback>fallback</span>
		</brn-avatar>
	`,
})
class Mock {
	protected readonly _image = IMAGE;
}

@Component({
	selector: 'brn-optimized-mock',
	imports: [BrnAvatarImage, BrnAvatarFallback, BrnAvatar, NgOptimizedImage],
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
	imports: [BrnAvatarImage, BrnAvatarFallback, BrnAvatar],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-avatar id="removable">
			@if (showImage()) {
				<img brnAvatarImage [src]="src()" alt="Avatar image" />
			}
			<span brnAvatarFallback>fallback</span>
		</brn-avatar>
	`,
})
class RemovableMock {
	public readonly showImage = signal(true);
	public readonly src = signal<string | undefined>(undefined);
}

describe('BrnAvatarComponent', () => {
	let component: Mock;
	let fixture: ComponentFixture<Mock>;

	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [{ provide: IMAGE_LOADER, useValue: () => IMAGE }],
		});
		fixture = TestBed.createComponent(Mock);
		component = fixture.componentInstance;
		fixture.autoDetectChanges();
	});

	it('should compile', () => {
		expect(component).toBeTruthy();
	});

	it('should render custom content [ngav-21, ngav-24]', () => {
		const empty = fixture.nativeElement.querySelector('#empty p');
		expect(empty.textContent).toEqual('empty');
	});

	it('should render the fallback when no image is provided [ngav-1, ngav-2, ngav-5, ngav-8]', () => {
		const fallback = fixture.nativeElement.querySelector('#fallbackOnly span');
		expect(fallback.textContent).toEqual('fallback');
		expect(getComputedStyle(fallback).visibility).not.toEqual('hidden');
	});

	it('should not set a display style on the host so caller classes can control visibility [ng-av-3]', () => {
		const avatar = fixture.nativeElement.querySelector('#fallbackOnly');
		expect(avatar.style.position).toEqual('relative');
		expect(avatar.style.display).toEqual('');
	});

	it('should render the fallback when the image has no src [av-10, av-31]', () => {
		const avatar = fixture.nativeElement.querySelector('#noSrc');
		const image = avatar.querySelector('img');
		const fallback = avatar.querySelector('span');

		expect(avatar.getAttribute('data-status')).toEqual('loading');
		expect(getComputedStyle(image).visibility).toEqual('hidden');
		expect(getComputedStyle(fallback).visibility).not.toEqual('hidden');
	});

	it('should show the image and hide the fallback once the image loads [av-2, av-11, av-20, av-31, ngav-10, ngav-16]', async () => {
		await vi.waitFor(() => {
			fixture.detectChanges();
			const avatar = fixture.nativeElement.querySelector('#good');
			const image = avatar.querySelector('img');
			const fallback = avatar.querySelector('span');

			expect(avatar.getAttribute('data-status')).toEqual('loaded');
			expect(getComputedStyle(image).visibility).not.toEqual('hidden');
			expect(getComputedStyle(fallback).visibility).toEqual('hidden');
		});
	});

	it('should keep the fallback visible when the image fails to load [av-3, av-21, ngav-11, ngav-17]', async () => {
		await vi.waitFor(() => {
			fixture.detectChanges();
			const avatar = fixture.nativeElement.querySelector('#error');
			const fallback = avatar.querySelector('span');

			expect(avatar.getAttribute('data-status')).toEqual('error');
			expect(getComputedStyle(fallback).visibility).not.toEqual('hidden');
		});
	});

	it('should support NgOptimizedImage [ng-av-1]', async () => {
		const optimizedFixture = TestBed.createComponent(OptimizedMock);
		optimizedFixture.autoDetectChanges();

		await vi.waitFor(() => {
			optimizedFixture.detectChanges();
			const avatar = optimizedFixture.nativeElement.querySelector('#optimized');
			const fallback = avatar.querySelector('span');

			expect(avatar.getAttribute('data-status')).toEqual('loaded');
			expect(getComputedStyle(fallback).visibility).toEqual('hidden');
		});
	});

	it('should reset the status to idle when a loading image is removed [ng-av-2]', async () => {
		const removableFixture = TestBed.createComponent(RemovableMock);
		removableFixture.autoDetectChanges();
		const avatar = removableFixture.nativeElement.querySelector('#removable');
		const fallback = avatar.querySelector('span');

		expect(avatar.getAttribute('data-status')).toEqual('loading');

		removableFixture.componentInstance.showImage.set(false);

		await vi.waitFor(() => {
			removableFixture.detectChanges();
			expect(avatar.getAttribute('data-status')).toEqual('idle');
			expect(getComputedStyle(fallback).visibility).not.toEqual('hidden');
		});
	});

	it('should reset the status to idle when an errored image is removed [ng-av-2]', async () => {
		const removableFixture = TestBed.createComponent(RemovableMock);
		removableFixture.autoDetectChanges();
		const avatar = removableFixture.nativeElement.querySelector('#removable');
		const fallback = avatar.querySelector('span');

		removableFixture.componentInstance.src.set('data:image/png;base64,invalid');

		await vi.waitFor(() => {
			removableFixture.detectChanges();
			expect(avatar.getAttribute('data-status')).toEqual('error');
		});

		removableFixture.componentInstance.showImage.set(false);

		await vi.waitFor(() => {
			removableFixture.detectChanges();
			expect(avatar.getAttribute('data-status')).toEqual('idle');
			expect(getComputedStyle(fallback).visibility).not.toEqual('hidden');
		});
	});

	it('should reset the status to idle when a loaded image is removed [av-4, ngav-25]', async () => {
		const removableFixture = TestBed.createComponent(RemovableMock);
		removableFixture.autoDetectChanges();
		const avatar = removableFixture.nativeElement.querySelector('#removable');

		removableFixture.componentInstance.src.set(IMAGE);

		await vi.waitFor(() => {
			removableFixture.detectChanges();
			expect(avatar.getAttribute('data-status')).toEqual('loaded');
		});

		removableFixture.componentInstance.showImage.set(false);

		await vi.waitFor(() => {
			removableFixture.detectChanges();
			expect(avatar.getAttribute('data-status')).toEqual('idle');
		});
	});
});
