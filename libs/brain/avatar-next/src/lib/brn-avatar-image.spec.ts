import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnAvatarImports, type BrnAvatarReportedStatus } from '../index';
import {
	FAR_AWAY,
	fire,
	hidden,
	IMAGE,
	mutationsDelivered,
	NEVER_FETCHED,
	OTHER_IMAGE,
	reportsCompleteImages,
	settle,
	statusOf,
	within,
} from './brn-avatar-testing.test';

@Component({
	selector: 'brn-mock',
	imports: [BrnAvatarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-avatar id="bad">
			<img brnAvatarImage #bad="brnAvatarImage" alt="Avatar image" />
			<span>{{ bad.canShow() }}</span>
		</brn-avatar>
		<brn-avatar id="loaded">
			<img [src]="_image" brnAvatarImage alt="Avatar image" #loaded="brnAvatarImage" />
			<span>{{ loaded.canShow() }}</span>
		</brn-avatar>
		<brn-avatar id="unloaded">
			<img [src]="laterSrc()" brnAvatarImage alt="Avatar image" #unloaded="brnAvatarImage" />
			<span>{{ unloaded.canShow() }}</span>
		</brn-avatar>
	`,
})
class BrnMock {
	protected readonly _image = IMAGE;
	public readonly laterSrc = signal('');
}

@Component({
	selector: 'brn-pending-mock',
	imports: [BrnAvatarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [style]="_farAway">
			<brn-avatar id="avatar">
				<img
					brnAvatarImage
					loading="lazy"
					alt="Jane Doe"
					crossorigin="anonymous"
					referrerpolicy="no-referrer"
					sizes="48px"
					[class]="cls()"
					[src]="src()"
					(loadingStatusChange)="statuses.push($event)"
					(load)="loads.push($event.type)"
					(error)="errors.push($event.type)"
				/>
				<span brnAvatarFallback>JD</span>
			</brn-avatar>
		</div>
	`,
})
class PendingMock {
	protected readonly _farAway = FAR_AWAY;
	public readonly src = signal<string>(NEVER_FETCHED);
	public readonly cls = signal('initial');
	public readonly statuses: BrnAvatarReportedStatus[] = [];
	public readonly loads: string[] = [];
	public readonly errors: string[] = [];
}

describe('BrnAvatarImage', () => {
	let fixture: ComponentFixture<BrnMock>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(BrnMock);
		await settle(fixture);
	});

	it('should compile [old-av-13]', () => {
		expect(fixture.componentInstance).toBeTruthy();
	});

	it('should return false when image has no src [old-av-14, ngav-15]', () => {
		expect(within(fixture, '#bad span').textContent).toEqual('false');
		expect(hidden(within(fixture, '#bad img'))).toBe(true);
	});

	it('should return false while the image is waiting for a src [old-av-15]', () => {
		expect(within(fixture, '#unloaded span').textContent).toEqual('false');
	});

	it('should return true when the image is loaded without error [old-av-16]', async () => {
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(within(fixture, '#loaded span').textContent).toEqual('true');
			expect(hidden(within(fixture, '#loaded img'))).toBe(false);
		});
	});

	it('should return true when a src is added after creation [old-av-17]', async () => {
		expect(within(fixture, '#unloaded span').textContent).toEqual('false');
		fixture.componentInstance.laterSrc.set(IMAGE);
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(within(fixture, '#unloaded span').textContent).toEqual('true');
		});
	});
});

describe.each([
	['zone', []],
	['zoneless', [provideZonelessChangeDetection()]],
])('BrnAvatarImage loading in place (%s)', (_name, providers) => {
	let fixture: ComponentFixture<PendingMock>;
	let host: PendingMock;
	let avatar: HTMLElement;
	let image: HTMLImageElement;
	let fallback: HTMLElement;

	async function render(): Promise<void> {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(PendingMock);
		host = fixture.componentInstance;
		await settle(fixture);
		avatar = within(fixture, '#avatar');
		image = within<HTMLImageElement>(fixture, 'img');
		fallback = within(fixture, 'span');
	}

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('leaves the native image attributes and the role of the image alone [av-13, ngav-13, ngav-14]', async () => {
		await render();
		expect(image.getAttribute('crossorigin')).toBe('anonymous');
		expect(image.getAttribute('referrerpolicy')).toBe('no-referrer');
		expect(image.getAttribute('sizes')).toBe('48px');
		expect(image.getAttribute('alt')).toBe('Jane Doe');
		expect(image.tagName).toBe('IMG');
		expect(image.getAttribute('role')).toBeNull();
	});

	it('mounts the image while loading without preloading it [av-19]', async () => {
		const constructed = vi.spyOn(window, 'Image');
		await render();
		expect(image.getAttribute('src')).toBe(NEVER_FETCHED);
		expect(statusOf(avatar)).toBe('loading');
		expect(hidden(fallback)).toBe(false);
		expect(constructed).not.toHaveBeenCalled();
	});

	it('fires loadingStatusChange when the image loads, and calls the user load handler [av-16, av-23]', async () => {
		await render();
		expect(host.statuses).toEqual(['loading']);
		fire(image, 'load');
		await settle(fixture);
		expect(host.statuses).toEqual(['loading', 'loaded']);
		expect(host.loads).toEqual(['load']);
		expect(hidden(fallback)).toBe(true);
	});

	it('fires loadingStatusChange when the image errors, and calls the user error handler [av-17, av-22]', async () => {
		await render();
		fire(image, 'error');
		await settle(fixture);
		expect(host.statuses).toEqual(['loading', 'error']);
		expect(host.errors).toEqual(['error']);
		expect(image.isConnected).toBe(true);
		expect(hidden(fallback)).toBe(false);
	});

	it('fires for cached image errors without emitting idle or loading [av-18]', async () => {
		reportsCompleteImages(0);
		await render();
		expect(host.statuses).toEqual(['error']);
		expect(statusOf(avatar)).toBe('error');
	});

	it('shows the image immediately for a cached src [av-46, ngav-20]', async () => {
		reportsCompleteImages(1);
		await render();
		expect(host.statuses).toEqual(['loaded']);
		expect(hidden(image)).toBe(false);
		expect(hidden(fallback)).toBe(true);
		expect(image.hasAttribute('data-starting-style')).toBe(false);
	});

	it('should transition between error and loaded across repeated events [ngav-19]', async () => {
		await render();
		fire(image, 'error');
		await settle(fixture);
		expect(statusOf(avatar)).toBe('error');
		fire(image, 'load');
		await settle(fixture);
		expect(statusOf(avatar)).toBe('loaded');
		fire(image, 'error');
		await settle(fixture);
		expect(statusOf(avatar)).toBe('error');
		expect(host.statuses).toEqual(['loading', 'error', 'loaded', 'error']);
	});

	it('resets the status when the src binding changes, and resolves again from the new load [av-26]', async () => {
		await render();
		fire(image, 'load');
		await settle(fixture);
		expect(hidden(fallback)).toBe(true);
		host.statuses.length = 0;

		host.src.set(`${NEVER_FETCHED}?second`);
		await mutationsDelivered(fixture);
		expect(host.statuses).toEqual(['loading']);
		expect(hidden(fallback)).toBe(false);

		fire(image, 'load');
		await settle(fixture);
		expect(host.statuses).toEqual(['loading', 'loaded']);
		expect(hidden(fallback)).toBe(true);
	});

	it('resets the status when the source of the rendered image is changed from outside the directive [av-25]', async () => {
		await render();
		fire(image, 'load');
		await settle(fixture);
		host.statuses.length = 0;

		image.setAttribute('src', `${NEVER_FETCHED}?outside`);
		await mutationsDelivered(fixture);
		expect(host.statuses).toEqual(['loading']);
		expect(hidden(fallback)).toBe(false);
	});

	it('reports an error when the source is removed while loading [ng-av-4]', async () => {
		await render();
		image.removeAttribute('src');
		await mutationsDelivered(fixture);
		expect(host.statuses).toEqual(['loading', 'error']);
		expect(hidden(fallback)).toBe(false);
	});

	it('preserves loaded status when another attribute of the image changes [av-30]', async () => {
		await render();
		fire(image, 'load');
		await settle(fixture);
		host.statuses.length = 0;
		host.cls.set('updated');
		await settle(fixture);
		expect(image.classList.contains('updated')).toBe(true);
		expect(host.statuses).toEqual([]);
		expect(statusOf(avatar)).toBe('loaded');
	});

	it('hides the image from assistive technology until it loads [av-31]', async () => {
		await render();
		expect(image.getAttribute('aria-hidden')).toBe('true');
		expect(hidden(image)).toBe(true);
		fire(image, 'load');
		await settle(fixture);
		expect(image.hasAttribute('aria-hidden')).toBe(false);
		expect(hidden(image)).toBe(false);
	});

	it('keeps the image hidden from assistive technology after an error [av-32]', async () => {
		await render();
		fire(image, 'error');
		await settle(fixture);
		expect(image.hasAttribute('data-error')).toBe(true);
		expect(image.getAttribute('aria-hidden')).toBe('true');
		expect(hidden(image)).toBe(true);
		expect(hidden(fallback)).toBe(false);
	});

	it('hides the image from assistive technology again when the source changes [av-33]', async () => {
		await render();
		fire(image, 'load');
		await settle(fixture);
		expect(image.hasAttribute('aria-hidden')).toBe(false);
		host.src.set(`${NEVER_FETCHED}?second`);
		await mutationsDelivered(fixture);
		expect(image.getAttribute('aria-hidden')).toBe('true');
	});

	it('marks the not-loaded states with data attributes [av-35]', async () => {
		await render();
		expect(image.hasAttribute('data-loading')).toBe(true);
		fire(image, 'load');
		await settle(fixture);
		expect(image.hasAttribute('data-loading')).toBe(false);
		expect(image.hasAttribute('data-error')).toBe(false);
		fire(image, 'error');
		await settle(fixture);
		expect(image.hasAttribute('data-error')).toBe(true);
	});

	it('does not apply data-ending-style when a loaded image goes back to loading [av-43]', async () => {
		await render();
		fire(image, 'load');
		await settle(fixture);
		host.src.set(`${NEVER_FETCHED}?second`);
		await mutationsDelivered(fixture);
		expect(image.hasAttribute('data-ending-style')).toBe(false);
		expect(image.hasAttribute('data-loading')).toBe(true);
	});

	it('resets the status when the source changes to an unloaded one [av-39]', async () => {
		await render();
		host.src.set(OTHER_IMAGE);
		image.loading = 'eager';
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(statusOf(avatar)).toBe('loaded');
		});
		host.statuses.length = 0;

		host.src.set('/missing-avatar.png');
		await mutationsDelivered(fixture);
		expect(image.hasAttribute('data-loading')).toBe(true);

		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(image.hasAttribute('data-error')).toBe(true);
		});
		expect(host.statuses).toEqual(['loading', 'error']);
	});
});
