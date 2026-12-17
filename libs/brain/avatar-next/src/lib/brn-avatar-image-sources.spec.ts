import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnAvatarImports, type BrnAvatarReportedStatus } from '../index';
import { FAR_AWAY, fire, hidden, IMAGE, NEVER_FETCHED, settle, statusOf, within } from './brn-avatar-testing.test';

@Component({
	imports: [BrnAvatarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-avatar id="srcset">
			<img brnAvatarImage sizes="48px" [attr.srcset]="_srcset" alt="" />
			<span brnAvatarFallback>JD</span>
		</brn-avatar>
		<brn-avatar id="real">
			<img brnAvatarImage [src]="_image" alt="Jane Doe" />
			<span brnAvatarFallback>JD</span>
		</brn-avatar>
		<brn-avatar id="sourceless">
			<img brnAvatarImage alt="" (loadingStatusChange)="statuses.push($event)" />
			<span brnAvatarFallback>JD</span>
		</brn-avatar>
		<div [style]="_farAway">
			<brn-avatar id="explicit">
				<img brnAvatarImage loading="lazy" aria-hidden="false" alt="Jane Doe" [src]="_never" />
				<span brnAvatarFallback>JD</span>
			</brn-avatar>
			<brn-avatar id="entering">
				<img
					brnAvatarImage
					loading="lazy"
					class="entering"
					alt=""
					[src]="_never"
					(transitionend)="ended.push($event.propertyName)"
				/>
			</brn-avatar>
			<brn-avatar id="starting-only">
				<img
					brnAvatarImage
					loading="lazy"
					class="starting-only"
					alt=""
					[src]="_never"
					(transitionrun)="ran.push($event.propertyName)"
				/>
			</brn-avatar>
		</div>
	`,
})
class Sources {
	protected readonly _srcset = `${IMAGE} 1x`;
	protected readonly _image = IMAGE;
	protected readonly _never = NEVER_FETCHED;
	protected readonly _farAway = FAR_AWAY;
	public readonly statuses: BrnAvatarReportedStatus[] = [];
	public readonly ended: string[] = [];
	public readonly ran: string[] = [];
}

const ENTRANCE_STYLES = `
	.entering {
		transition: opacity 20ms linear !important;
	}
	.entering[data-loading],
	.entering[data-starting-style] {
		opacity: 0;
	}
	.starting-only {
		transition: opacity 200ms linear !important;
	}
	.starting-only[data-starting-style] {
		opacity: 0;
	}
`;

describe('BrnAvatarImage sources', () => {
	const styles = document.createElement('style');

	beforeAll(() => {
		styles.textContent = ENTRANCE_STYLES;
		document.head.append(styles);
	});

	afterAll(() => {
		styles.remove();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	async function render() {
		const constructed = vi.spyOn(window, 'Image');
		const fixture = TestBed.createComponent(Sources);
		await settle(fixture);
		return { fixture, constructed };
	}

	it('shows the image when only srcset is provided [av-14]', async () => {
		const { fixture } = await render();
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(statusOf(within(fixture, '#srcset'))).toBe('loaded');
		});
		expect(within(fixture, '#srcset img').hasAttribute('src')).toBe(false);
		expect(hidden(within(fixture, '#srcset span'))).toBe(true);
	});

	it('loads the image without a detached preload [av-28]', async () => {
		const { fixture, constructed } = await render();
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(hidden(within(fixture, '#real span'))).toBe(true);
		});
		expect(within(fixture, '#real img').getAttribute('src')).toBe(IMAGE);
		expect(constructed).not.toHaveBeenCalled();
	});

	it('reports an error when there is no source [av-29]', async () => {
		const { fixture } = await render();
		expect(fixture.componentInstance.statuses).toEqual(['error']);
		expect(hidden(within(fixture, '#sourceless span'))).toBe(false);
	});

	it('preserves an explicitly provided aria-hidden value [av-34]', async () => {
		const { fixture } = await render();
		const image = within(fixture, '#explicit img');
		expect(image.getAttribute('aria-hidden')).toBe('false');
		fire(image, 'load');
		await settle(fixture);
		expect(hidden(within(fixture, '#explicit span'))).toBe(true);
		expect(image.getAttribute('aria-hidden')).toBe('false');
	});

	it('triggers the enter animation via data-starting-style when the image loads [av-40]', async () => {
		const { fixture } = await render();
		const image = within(fixture, '#entering img');
		expect(image.hasAttribute('data-starting-style')).toBe(false);
		expect(getComputedStyle(image).opacity).toBe('0');
		fire(image, 'load');
		fixture.detectChanges();
		expect(image.hasAttribute('data-starting-style')).toBe(true);
		expect(image.hasAttribute('data-loading')).toBe(false);
		expect(hidden(image)).toBe(false);
		expect(getComputedStyle(image).opacity).toBe('0');
		await vi.waitFor(() => {
			fixture.detectChanges();
			expect(image.hasAttribute('data-starting-style')).toBe(false);
		});
		await vi.waitFor(() => {
			expect(fixture.componentInstance.ended).toEqual(['opacity']);
		});
		expect(getComputedStyle(image).opacity).toBe('1');
	});

	it('keeps data-starting-style on the image until the browser has painted it [av-40]', async () => {
		const { fixture } = await render();
		const image = within(fixture, '#starting-only img');
		fire(image, 'load');
		await vi.waitFor(() => {
			expect(statusOf(within(fixture, '#starting-only'))).toBe('loaded');
			expect(image.hasAttribute('data-starting-style')).toBe(false);
		});
		await vi.waitFor(() => {
			expect(fixture.componentInstance.ran).toContain('opacity');
		});
	});
});
