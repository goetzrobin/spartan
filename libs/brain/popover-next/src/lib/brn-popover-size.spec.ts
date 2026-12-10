import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports, createBrnPopoverHandle } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

interface Payload {
	readonly name: string;
	readonly width: number;
	readonly height: number;
}

const SMALL: Payload = { name: 'small', width: 120, height: 40 };
const LARGE: Payload = { name: 'large', width: 260, height: 110 };

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			brnPopoverTrigger
			[handle]="handle"
			[payload]="small"
			id="small"
			style="position: fixed; top: 300px; left: 100px"
		>
			Small
		</button>
		<button
			brnPopoverTrigger
			[handle]="handle"
			[payload]="large()"
			id="large"
			style="position: fixed; top: 300px; left: 400px"
		>
			Large
		</button>
		<div brnPopover [handle]="handle" [keepMounted]="keepMounted()" [side]="side()" sideCollision="none">
			<div
				brnPopoverContent
				*brnPopoverPortal="let ctx; handle: handle"
				positionerClass="brn-test-sized-positioner"
				class="brn-test-sized-popup"
				data-testid="popup"
			>
				@if (viewport()) {
					<div brnPopoverViewport data-testid="viewport">
						<div
							*brnPopoverViewportContent
							data-testid="content"
							[style.width.px]="ctx.payload?.width"
							[style.height.px]="ctx.payload?.height"
						>
							{{ ctx.payload?.name }}
						</div>
					</div>
				} @else {
					<div data-testid="content" style="width: 90px; height: 30px">plain</div>
				}
			</div>
		</div>
	`,
})
class Sized {
	public readonly handle = createBrnPopoverHandle<Payload>();
	public readonly small = SMALL;
	public readonly large = signal(LARGE);
	public readonly viewport = signal(true);
	public readonly keepMounted = signal(false);
	public readonly side = signal<'bottom' | 'top'>('bottom');
}

const STYLE = `
	.brn-test-sized-positioner { width: var(--positioner-width); height: var(--positioner-height); }
	.brn-test-sized-popup {
		box-sizing: border-box;
		overflow: hidden;
		width: var(--popup-width, auto);
		height: var(--popup-height, auto);
		transition: width 0.2s linear, height 0.2s linear !important;
	}
`;

interface Sample {
	readonly popup: string;
	readonly positioner: string;
	readonly width: number;
	readonly height: number;
	readonly text: string;
}

const popup = () => document.querySelector<HTMLElement>('[data-testid="popup"]');
const positioner = () => document.querySelector<HTMLElement>('[data-brn-popover-positioner]');
const variables = (element: HTMLElement | null, name: 'popup' | 'positioner') =>
	`${element?.style.getPropertyValue(`--${name}-width`) ?? ''} ${element?.style.getPropertyValue(`--${name}-height`) ?? ''}`.trim();
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

function sample(): Sample {
	const rect = popup()?.getBoundingClientRect();
	return {
		popup: variables(popup(), 'popup'),
		positioner: variables(positioner(), 'positioner'),
		width: Math.round(rect?.width ?? Number.NaN),
		height: Math.round(rect?.height ?? Number.NaN),
		text: document.querySelector('[data-current]')?.textContent?.trim() ?? '',
	};
}

function press(id: string): void {
	const element = document.getElementById(id) as HTMLElement;
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

async function until(fixture: ComponentFixture<unknown>, check: () => boolean): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			expect(check()).toBe(true);
		},
		{ timeout: 4000, interval: 10 },
	);
}

async function framesUntil(fixture: ComponentFixture<unknown>, done: (latest: Sample) => boolean): Promise<Sample[]> {
	const frames: Sample[] = [];
	const limit = 120;
	for (let index = 0; index < limit; index += 1) {
		fixture.detectChanges();
		await frame();
		const latest = sample();
		frames.push(latest);
		if (done(latest)) return frames;
	}
	throw new Error(`not done after ${limit} frames: ${JSON.stringify(frames.at(-1))}`);
}

function recordPopupVariables(): { readonly written: string[]; stop(): void } {
	const written: string[] = [];
	const element = popup() as HTMLElement;
	const observer = new MutationObserver(() => {
		const now = variables(element, 'popup');
		if (written.at(-1) !== now) written.push(now);
	});
	observer.observe(element, { attributes: true, attributeFilter: ['style'] });
	return {
		written,
		stop: () => {
			observer.disconnect();
		},
	};
}

const monotonic = (values: readonly number[]) =>
	values.every((value, index) => index === 0 || value >= (values[index - 1] ?? value));

describe.each(brnChangeDetectionModes)('BrnPopover popup size (%s)', (_mode, providers) => {
	const style = document.createElement('style');

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
		style.textContent = STYLE;
		document.head.append(style);
	});

	afterEach(() => {
		style.remove();
		document.body.innerHTML = '';
	});

	async function opened(setup: (host: Sized) => void = () => undefined): Promise<ComponentFixture<Sized>> {
		const fixture = TestBed.createComponent(Sized);
		setup(fixture.componentInstance);
		fixture.detectChanges();
		await fixture.whenStable();
		press('small');
		await until(fixture, () => popup() !== null && popup()?.hasAttribute('data-starting-style') === false);
		return fixture;
	}

	it('writes no size variables for a popup without a viewport [ng-28]', async () => {
		const fixture = await opened((host) => {
			host.viewport.set(false);
		});
		await frame();
		expect(sample()).toMatchObject({ popup: '', positioner: '', width: 90, height: 30 });
		fixture.destroy();
	});

	it('gives the positioner the measured size and leaves the popup at auto when it opens [ng-28]', async () => {
		const fixture = await opened();
		await until(fixture, () => sample().positioner !== '');
		expect(sample()).toEqual({ popup: 'auto auto', positioner: '120px 40px', width: 120, height: 40, text: 'small' });
		fixture.destroy();
	});

	it('goes from the old size to the new one on a switch: old first, growing each frame, then auto [ng-29]', async () => {
		const fixture = await opened();
		await until(fixture, () => sample().positioner === '120px 40px');
		const record = recordPopupVariables();
		press('large');
		const frames = await framesUntil(fixture, (latest) => latest.text === 'large' && latest.popup === 'auto auto');
		record.stop();
		const switched = frames.filter((entry) => entry.text === 'large');
		expect(record.written).toEqual(['120px 40px', '260px 110px', 'auto auto']);
		expect(switched.map((entry) => entry.positioner)).toEqual(switched.map(() => '260px 110px'));
		expect(switched[0]?.width).toBeLessThan(200);
		expect(monotonic(switched.map((entry) => entry.width))).toBe(true);
		expect(monotonic(switched.map((entry) => entry.height))).toBe(true);
		expect(switched.some((entry) => entry.width > 120 && entry.width < 260)).toBe(true);
		expect(switched.at(-1)).toEqual({
			popup: 'auto auto',
			positioner: '260px 110px',
			width: 260,
			height: 110,
			text: 'large',
		});
		fixture.destroy();
	});

	it('measures again when the payload of the shown trigger changes [ng-29]', async () => {
		const fixture = await opened();
		press('large');
		await until(fixture, () => sample().text === 'large' && sample().popup === 'auto auto');
		const record = recordPopupVariables();
		fixture.componentInstance.large.set({ name: 'larger', width: 300, height: 150 });
		const frames = await framesUntil(fixture, (latest) => latest.text === 'larger' && latest.popup === 'auto auto');
		record.stop();
		expect(record.written).toEqual(['260px 110px', '300px 150px', 'auto auto']);
		expect(frames.at(-1)).toEqual({
			popup: 'auto auto',
			positioner: '300px 150px',
			width: 300,
			height: 150,
			text: 'larger',
		});
		fixture.destroy();
	});

	it('measures a kept-mounted popup again when it reopens on another trigger, with no morph from the closed size [ng-29]', async () => {
		const fixture = await opened((host) => {
			host.keepMounted.set(true);
		});
		await until(fixture, () => sample().positioner === '120px 40px');
		fixture.componentInstance.handle.close();
		await until(
			fixture,
			() => popup()?.hasAttribute('data-closed') === true && !popup()?.hasAttribute('data-ending-style'),
		);
		expect(sample().positioner).toBe('120px 40px');
		press('large');
		await until(fixture, () => sample().positioner === '260px 110px');
		expect(sample().popup).toBe('auto auto');
		fixture.destroy();
	});

	it('keeps the bottom edge in place while a popup above its trigger grows [ng-29]', async () => {
		const fixture = await opened((host) => {
			host.side.set('top');
		});
		await until(fixture, () => sample().positioner === '120px 40px' && popup()?.style.position === 'absolute');
		const bottom = () => Math.round(popup()?.getBoundingClientRect().bottom ?? Number.NaN);
		await until(fixture, () => bottom() <= 300);
		const before = bottom();
		press('large');
		const bottoms: number[] = [];
		await framesUntil(fixture, (latest) => {
			bottoms.push(bottom());
			return latest.text === 'large' && latest.popup === 'auto auto';
		});
		expect([...new Set(bottoms)]).toEqual([before]);
		fixture.destroy();
	});

	it('removes the variables when the viewport is removed [ng-31]', async () => {
		const fixture = await opened();
		await until(fixture, () => sample().positioner === '120px 40px');
		fixture.componentInstance.viewport.set(false);
		await until(fixture, () => document.querySelector('[data-testid="viewport"]') === null);
		expect(sample()).toMatchObject({ popup: '', positioner: '' });
		fixture.destroy();
	});
});
