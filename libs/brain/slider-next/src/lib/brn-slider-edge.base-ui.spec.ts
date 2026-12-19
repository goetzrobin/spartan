import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSliderImports } from '../index';
import { byTestId, settle } from './brn-slider-testing.test';

const CONTROL = 'position: relative; display: block; width: 100%; height: 10px';
const THUMB = 'display: block; width: 40px; height: 10px';

@Component({
	selector: 'brn-test-edge-slider',
	imports: [BrnSliderImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="wrapper" [style.width.px]="width()">
			<div brnSliderRoot thumbAlignment="edge" [value]="value()">
				<div brnSliderControl data-testid="control" [style]="_control">
					<div brnSliderTrack><div brnSliderIndicator data-testid="indicator"></div></div>
					@if (byValue()) {
						@for (thumbValue of value(); track thumbValue) {
							<div brnSliderThumb [attr.data-testid]="'thumb-' + thumbValue" [style]="_thumb"></div>
						}
					} @else {
						@for (thumbValue of value(); track $index) {
							<div brnSliderThumb [attr.data-testid]="'thumb-' + $index" [style]="_thumb"></div>
						}
					}
				</div>
			</div>
		</div>
	`,
})
class EdgeSlider {
	public readonly value = signal<readonly number[]>([20, 50, 80]);
	public readonly width = signal(200);
	public readonly byValue = signal(false);
	protected readonly _control = CONTROL;
	protected readonly _thumb = THUMB;
}

function frames(): Promise<void> {
	return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

async function until(check: () => void): Promise<void> {
	for (let attempt = 0; attempt < 20; attempt++) {
		try {
			check();
			return;
		} catch {
			await frames();
		}
	}
	check();
}

async function renderEdge(configure: (host: EdgeSlider) => void = () => undefined) {
	const fixture = TestBed.createComponent(EdgeSlider);
	configure(fixture.componentInstance);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance, update: () => settle(fixture) };
}

const left = (element: Element) =>
	element.getBoundingClientRect().left - byTestId('control').getBoundingClientRect().left;
const right = (element: Element) =>
	element.getBoundingClientRect().right - byTestId('control').getBoundingClientRect().left;
const center = (element: Element) => left(element) + element.getBoundingClientRect().width / 2;

describe('BrnSliderThumb edge alignment (Base UI)', () => {
	for (const { name, nextWidth } of [
		{ name: 'with a resize', nextWidth: 600 },
		{ name: 'without a resize', nextWidth: 200 },
	]) {
		it(`moves the indicator end to a thumb that becomes the last thumb (${name}) [sld-195]`, async () => {
			const { host, update } = await renderEdge();
			const indicator = byTestId('indicator');
			await until(() => expect(right(indicator)).toBeCloseTo(center(byTestId('thumb-2'))));
			await frames();
			host.value.set([20, 50]);
			host.width.set(nextWidth);
			await update();
			expect(document.querySelector('[data-testid="thumb-2"]')).toBe(null);
			const thumb = byTestId('thumb-1');
			await until(() => expect(right(indicator)).toBeCloseTo(center(thumb)));
		});
	}

	it('moves the indicator start to a thumb that becomes the first thumb [sld-196]', async () => {
		const { host, update } = await renderEdge((h) => h.byValue.set(true));
		const indicator = byTestId('indicator');
		await until(() => expect(left(indicator)).toBeCloseTo(center(byTestId('thumb-20'))));
		await frames();
		host.value.set([50, 80]);
		await update();
		expect(document.querySelector('[data-testid="thumb-20"]')).toBe(null);
		const thumb = byTestId('thumb-50');
		await until(() => expect(left(indicator)).toBeCloseTo(center(thumb)));
	});

	it('disconnects its ResizeObserver when the slider unmounts during the mount measurement [sld-197]', async () => {
		const Original = window.ResizeObserver;
		const observed = new Map<ResizeObserver, Element[]>();
		const disconnected = new Set<ResizeObserver>();
		const destroy: { run: () => void; destroyed: () => boolean } = {
			run: () => undefined,
			destroyed: () => false,
		};
		const shown = vi.fn();
		const proto = Original.prototype;
		const observe = proto.observe;
		const disconnect = proto.disconnect;
		vi.spyOn(proto, 'observe').mockImplementation(function watched(
			this: ResizeObserver,
			target: Element,
			options?: ResizeObserverOptions,
		) {
			observed.set(this, [...(observed.get(this) ?? []), target]);
			observe.call(this, target, options);
		});
		vi.spyOn(proto, 'disconnect').mockImplementation(function watched(this: ResizeObserver) {
			disconnected.add(this);
			disconnect.call(this);
		});
		vi.spyOn(window, 'ResizeObserver').mockImplementation(function created(callback: ResizeObserverCallback) {
			return new Original((entries, observer) => {
				callback(entries, observer);
				if (shown.mock.calls.length > 0) return;
				if (!entries.some((entry) => entry.target.getAttribute('data-testid') === 'control')) return;
				if (byTestId('indicator').style.visibility === 'hidden') return;
				shown();
				destroy.run();
			});
		});
		try {
			const fixture = TestBed.createComponent(EdgeSlider);
			fixture.componentInstance.value.set([30]);
			destroy.run = () => fixture.destroy();
			destroy.destroyed = () => fixture.componentRef.hostView.destroyed;
			fixture.detectChanges();
			await until(() => expect(shown).toHaveBeenCalledTimes(1));
			await frames();
		} finally {
			vi.restoreAllMocks();
		}
		expect(destroy.destroyed()).toBe(true);
		const controlObservers = [...observed].filter(([, targets]) =>
			targets.some((target) => target.getAttribute('data-testid') === 'control'),
		);
		expect(controlObservers.length).toBeGreaterThan(0);
		expect(controlObservers.filter(([observer]) => !disconnected.has(observer))).toEqual([]);
	});

	async function single(): Promise<{ control: HTMLElement; thumb: HTMLElement }> {
		await renderEdge((h) => h.value.set([0]));
		const control = byTestId('control');
		const thumb = byTestId('thumb-0');
		await until(() => expect(left(thumb)).toBe(0));
		await frames();
		return { control, thumb };
	}

	function readThumbOnNextResize(control: HTMLElement, thumb: HTMLElement) {
		return new Promise<{ startGap: number; visibility: string }>((resolve) => {
			const observer = new ResizeObserver(() => {
				const rect = control.getBoundingClientRect();
				if (rect.width === 0) return;
				observer.disconnect();
				resolve({ startGap: thumb.getBoundingClientRect().left - rect.left, visibility: thumb.style.visibility });
			});
			observer.observe(control);
		});
	}

	describe('updates inset positions before the next paint', () => {
		it('after the control resizes [sld-198]', async () => {
			const { control, thumb } = await single();
			const painted = readThumbOnNextResize(control, thumb);
			byTestId('wrapper').style.width = '600px';
			await frames();
			expect(await painted).toEqual({ startGap: 0, visibility: '' });
		});

		it('after the slider is shown again [sld-199]', async () => {
			const { control, thumb } = await single();
			const wrapper = byTestId('wrapper');
			wrapper.style.display = 'none';
			await frames();
			expect(control.getBoundingClientRect().width).toBe(0);
			const painted = readThumbOnNextResize(control, thumb);
			wrapper.style.display = '';
			await frames();
			expect(await painted).toEqual({ startGap: 0, visibility: '' });
		});
	});
});
