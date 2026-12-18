import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSliderImports } from '../index';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, inputs, pointer, settle, thumbs, x } from './brn-slider-testing.test';

function pin(element: HTMLElement, left: number, width = 0): void {
	const control = byTestId('control').getBoundingClientRect();
	vi.spyOn(element, 'getBoundingClientRect').mockImplementation(
		() => new DOMRect(control.left + left, control.top, width, 10),
	);
}

@Component({
	imports: [BrnSliderImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSliderControl></div>
	`,
})
class Orphan {}

@Component({
	imports: [BrnSliderImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSliderRoot
			[value]="value()"
			[min]="0"
			[max]="100"
			(valueChange)="changed($event)"
			(valueCommitted)="commits.push($event)"
		>
			<div
				brnSliderControl
				data-testid="control"
				style="position: relative; display: block; width: 100px; height: 20px"
			>
				@for (entry of value(); track $index) {
					<div
						brnSliderThumb
						[attr.data-testid]="'thumb-' + $index"
						style="display: block; width: 10px; height: 10px"
					></div>
				}
			</div>
		</div>
	`,
})
class Resizing {
	public readonly value = signal<readonly number[]>([10, 20, 30]);
	public readonly roundTrip = signal(false);
	public readonly changes: unknown[] = [];
	public readonly commits: unknown[] = [];

	protected changed(value: unknown): void {
		this.changes.push(value);
		if (this.roundTrip() && Array.isArray(value)) this.value.set(value);
	}
}

async function resizing(start: readonly number[], roundTrip: boolean) {
	const fixture = TestBed.createComponent(Resizing);
	fixture.componentInstance.value.set(start);
	fixture.componentInstance.roundTrip.set(roundTrip);
	await settle(fixture);
	return { fixture, host: fixture.componentInstance };
}

describe('BrnSliderControl (Base UI)', () => {
	it('does not apply a tabIndex by default [sld-2]', async () => {
		await renderSlider((h) => h.defaultValue.set(50));
		expect(byTestId('control')).not.toHaveAttribute('tabindex');
	});

	it('throws a descriptive error when rendered outside Slider.Root [sld-3]', () => {
		expect(() => TestBed.createComponent(Orphan)).toThrow(
			'BrnSliderControl: BrnSliderRoot is missing. Slider parts read their state from the slider root.',
		);
	});

	it('moves the first of several thumbs stacked at the maximum [sld-4]', async () => {
		const { host } = await renderSlider((h) => {
			h.thumbCount.set(3);
			h.defaultValue.set([100, 100, 100]);
		});
		const last = thumbs()[2] as HTMLElement;
		pin(last, 90, 20);
		pointer('pointerdown', last, x(100));
		pointer('pointermove', document.body, x(50));
		expect(host.changes.at(-1)).toEqual([50, 100, 100]);
		expect(host.details.at(-1)).toEqual(expect.objectContaining({ activeThumbIndex: 0, reason: 'drag' }));
	});

	it('clears the grabbed offset when swapping to a thumb that is not rendered [sld-5]', async () => {
		const { host } = await renderSlider((h) => {
			h.thumbCount.set(1);
			h.defaultValue.set([20, 40]);
			h.collision.set('swap');
		});
		const thumb = thumbs()[0] as HTMLElement;
		pin(thumb, 10, 20);
		pointer('pointerdown', thumb, x(30));
		pointer('pointermove', document.body, x(70));
		pointer('pointermove', document.body, x(80));
		expect(host.changes.at(-1)).toEqual([40, 80]);
	});

	it('ignores a drag when collision behavior cannot satisfy the minimum distance [sld-6]', async () => {
		const { host } = await renderSlider((h) => {
			h.thumbCount.set(2);
			h.value.set([20, 40]);
			h.collision.set('none');
			h.minSteps.set(50);
		});
		const thumb = thumbs()[0] as HTMLElement;
		pin(thumb, 10, 20);
		pointer('pointerdown', thumb, x(20));
		pointer('pointermove', document.body, x(80));
		expect(host.changes).toEqual([]);
	});

	it.each([
		{
			orientation: 'horizontal' as const,
			thumbAt: { left: 40, top: 0, width: 20, height: 10 },
			press: { x: 10, y: 5 },
		},
		{ orientation: 'vertical' as const, thumbAt: { left: 0, top: 40, width: 10, height: 20 }, press: { x: 5, y: 90 } },
	])(
		'resolves a press on the thumb inside the control ($orientation) [sld-7]',
		async ({ orientation, thumbAt, press }) => {
			const { host, update } = await renderSlider((h) => {
				h.defaultValue.set(50);
				h.orientation.set(orientation);
				h.alignment.set('edge-client-only');
			});
			const control = byTestId('control');
			const rect = control.getBoundingClientRect();
			const size =
				orientation === 'vertical'
					? new DOMRect(rect.left, rect.top, 10, 100)
					: new DOMRect(rect.left, rect.top, 100, 10);
			vi.spyOn(control, 'getBoundingClientRect').mockReturnValue(size);
			const thumb = thumbs()[0] as HTMLElement;
			vi.spyOn(thumb, 'getBoundingClientRect').mockReturnValue(
				new DOMRect(rect.left + thumbAt.left, rect.top + thumbAt.top, thumbAt.width, thumbAt.height),
			);
			thumb.style.width = `${thumbAt.width}px`;
			thumb.style.height = `${thumbAt.height}px`;
			await update();
			pointer('pointerdown', control, { x: rect.left + press.x, y: rect.top + press.y });
			expect(host.changes).toEqual([0]);
		},
	);

	it('preserves single-element array values on track press [sld-8]', async () => {
		const { host } = await renderSlider((h) => h.defaultValue.set([25]));
		pointer('pointerdown', byTestId('control'), x(50));
		pointer('pointerup', document.body, x(50), { buttons: 0 });
		expect(host.changes[0]).toEqual([50]);
		expect(host.commits[0]).toEqual([50]);
	});

	it('releases pointer capture when the interaction ends [sld-9]', async () => {
		await renderSlider((h) => h.defaultValue.set(20));
		const control = byTestId('control');
		const released: number[] = [];
		vi.spyOn(control, 'setPointerCapture').mockImplementation(() => undefined);
		vi.spyOn(control, 'hasPointerCapture').mockReturnValue(true);
		vi.spyOn(control, 'releasePointerCapture').mockImplementation((id) => released.push(id));
		pointer('pointerdown', control, x(40), { pointerId: 7, pointerType: 'mouse' });
		pointer('pointerup', document.body, x(40), { pointerId: 7, pointerType: 'mouse', buttons: 0 });
		expect(released).toEqual([7]);
	});

	it('handles touch interactions that originate on a text node [sld-11]', async () => {
		const { host, fixture } = await renderSlider((h) => h.defaultValue.set(20));
		const text = document.createElement('span');
		text.textContent = 'Track';
		byTestId('control', fixture.nativeElement).appendChild(text);
		const node = text.firstChild as Text;
		pointer('pointerdown', node, x(60), { pointerType: 'touch' });
		expect(host.changes).toEqual([60]);
	});

	it('ignores touch interactions when no thumbs are composed [sld-12]', async () => {
		const { host } = await renderSlider((h) => {
			h.defaultValue.set(20);
			h.thumbCount.set(0);
			h.alignment.set('edge-client-only');
		});
		pointer('pointerdown', byTestId('control'), x(60), { pointerType: 'touch' });
		pointer('pointermove', document.body, x(80), { pointerType: 'touch' });
		expect(host.changes).toEqual([]);
	});

	describe('cancelled gestures', () => {
		it.each(['pointerup', 'pointercancel'])(
			'ignores %s from another finger during a touch drag [sld-13]',
			async (type) => {
				const { host, update } = await renderSlider((h) => h.defaultValue.set(20));
				const control = byTestId('control');
				const first = { pointerId: 1, pointerType: 'touch' };
				const second = { pointerId: 2, pointerType: 'touch' };
				pointer('pointerdown', control, x(40), first);
				pointer('pointermove', document.body, x(70), first);
				pointer('pointerdown', document.body, x(90), second);
				pointer(type, document.body, x(90), second);
				await update();
				expect(host.commits).toEqual([]);
				expect(control).toHaveAttribute('data-dragging', '');
				pointer('pointermove', document.body, x(80), first);
				expect(host.changes.at(-1)).toBe(80);
				pointer('pointercancel', document.body, x(80), first);
				await update();
				expect(host.commitDetails).toHaveLength(1);
				expect(host.commitDetails[0]?.value).toBe(80);
				expect(host.commitDetails[0]?.reason).toBe('drag');
				expect(control).not.toHaveAttribute('data-dragging');
			},
		);

		it.each(['mouse', 'pen'])(
			'ends a cancelled %s drag after disabling and re-enabling during a touch drag [sld-14]',
			async (pointerType) => {
				const { host, update } = await renderSlider((h) => h.defaultValue.set(20));
				const control = byTestId('control');
				pointer('pointerdown', control, x(40), { pointerId: 1, pointerType: 'touch' });
				host.disabled.set(true);
				await update();
				host.disabled.set(false);
				await update();
				const next = { pointerId: 7, pointerType };
				pointer('pointerdown', control, x(50), next);
				pointer('pointermove', document.body, x(70), next);
				pointer('pointercancel', document.body, x(70), next);
				await update();
				expect(host.commitDetails).toHaveLength(1);
				expect(host.commitDetails[0]?.value).toBe(70);
				expect(host.commitDetails[0]?.reason).toBe('drag');
				expect(control).not.toHaveAttribute('data-dragging');
				const before = host.changes.length;
				pointer('pointermove', document.body, x(90), next);
				pointer('pointerup', document.body, x(90), { ...next, buttons: 0 });
				expect(host.changes).toHaveLength(before);
				expect(host.commits).toHaveLength(1);
			},
		);

		it.each(['mouse', 'pen'])('commits and ends a %s drag on pointercancel [sld-15]', async (pointerType) => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(20));
			const control = byTestId('control');
			const next = { pointerId: 7, pointerType };
			pointer('pointerdown', control, x(40), next);
			pointer('pointermove', document.body, x(70), next);
			await update();
			expect(control).toHaveAttribute('data-dragging', '');
			pointer('pointercancel', document.body, x(70), next);
			await update();
			expect(host.commits).toEqual([70]);
			expect(control).not.toHaveAttribute('data-dragging');
			const before = host.changes.length;
			pointer('pointerdown', document.body, x(90), next);
			pointer('pointermove', document.body, x(90), next);
			pointer('pointerup', document.body, x(90), { ...next, buttons: 0 });
			expect(host.changes).toHaveLength(before);
			expect(host.commits).toHaveLength(1);
		});
	});

	it('does not resurrect a removed thumb value when the range shrinks mid-drag [sld-17]', async () => {
		const { fixture, host } = await resizing([10, 20, 30], false);
		pointer('pointerdown', byTestId('thumb-2'), x(30));
		pointer('pointermove', document.body, x(50));
		expect(host.changes.at(-1)).toEqual([10, 20, 50]);
		host.value.set([10, 20]);
		await settle(fixture);
		expect(inputs()).toHaveLength(2);
		host.changes.length = 0;
		host.commits.length = 0;
		pointer('pointermove', document.body, x(50));
		pointer('pointerup', document.body, x(50), { buttons: 0 });
		expect(host.changes).toEqual([]);
		expect(host.commits).toEqual([]);
	});

	it('does not commit a stale value when the range shrinks mid-drag and the pressed thumb stays valid [sld-18]', async () => {
		const { fixture, host } = await resizing([10, 20, 30], false);
		pointer('pointerdown', byTestId('thumb-1'), x(20));
		pointer('pointermove', document.body, x(40));
		expect(host.changes.at(-1)).toHaveLength(3);
		host.value.set([10, 20]);
		await settle(fixture);
		expect(inputs()).toHaveLength(2);
		host.commits.length = 0;
		pointer('pointerup', document.body, x(40), { buttons: 0 });
		expect(host.commits).toEqual([]);
	});

	it('clears cached interaction state when the controlled range grows mid-drag [sld-19]', async () => {
		const { fixture, host } = await resizing([10, 20], true);
		pointer('pointerdown', byTestId('thumb-1'), x(20));
		pointer('pointermove', document.body, x(40));
		host.value.set([10, 20, 30]);
		await settle(fixture);
		expect(inputs()).toHaveLength(3);
		host.changes.length = 0;
		host.commits.length = 0;
		pointer('pointerup', document.body, x(40), { buttons: 0 });
		expect(host.commits).toEqual([]);
		pointer('pointerdown', byTestId('thumb-2'), x(30));
		pointer('pointermove', document.body, x(80));
		pointer('pointerup', document.body, x(80), { buttons: 0 });
		const next = host.changes.at(-1);
		expect(next).toEqual([10, 20, 80]);
		expect(host.commits).toEqual([next]);
	});
});
