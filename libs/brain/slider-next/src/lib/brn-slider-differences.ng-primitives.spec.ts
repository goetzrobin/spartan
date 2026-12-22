import { reflectComponentType } from '@angular/core';
import { render } from '@testing-library/angular';
import { BrnSliderControl } from './brn-slider-control';
import { renderSlider } from './brn-slider-host.test';
import { BrnSliderRoot } from './brn-slider-root';
import { all, byTestId, one, pointer, thumbInput, thumbs, x } from './brn-slider-testing.test';
import { BrnSliderThumb } from './brn-slider-thumb';

type Rendered = Awaited<ReturnType<typeof renderSlider>>;

const imports = [BrnSliderRoot, BrnSliderControl, BrnSliderThumb];

const dragging = () => byTestId('control').hasAttribute('data-dragging');
const thumbOutputs = () => reflectComponentType(BrnSliderThumb)?.outputs.map(({ propName }) => propName);
const dragged = ({ host }: Rendered) =>
	host.details.map(({ value, reason, activeThumbIndex }) => ({ value, reason, activeThumbIndex }));
const committed = ({ host }: Rendered) => host.commitDetails.map(({ value, reason }) => ({ value, reason }));

const single = () => renderSlider((h) => h.defaultValue.set(50));

const range = (value: readonly number[] = [20, 80]) =>
	renderSlider((h) => {
		h.defaultValue.set([...value]);
		h.thumbCount.set(2);
	});

async function press(rendered: Rendered, index: number, at: number, type = 'mouse'): Promise<void> {
	pointer('pointerdown', thumbs()[index] ?? document.body, x(at), { pointerType: type });
	await rendered.update();
}

async function finish(rendered: Rendered, at: number, type = 'pointerup'): Promise<void> {
	pointer(type, document, x(at), { buttons: 0 });
	await rendered.update();
}

describe('BrnSlider differences from ng-primitives', () => {
	describe('no dragStart and dragEnd outputs', () => {
		it.each([
			['should emit dragStart when pointer down on low thumb [ngsld-87]', 0, 20],
			['should emit dragStart when pointer down on high thumb [ngsld-89]', 1, 80],
		])('range: %s', async (_title, index, at) => {
			const rendered = await range();
			await press(rendered, index, at);
			expect(thumbOutputs()).toEqual([]);
			expect(dragging()).toBe(true);
			expect(thumbInput(index)).toHaveFocus();
			expect(dragged(rendered)).toEqual([]);
			expect(committed(rendered)).toEqual([]);
			await finish(rendered, at);
		});

		it.each([
			['should emit dragEnd when pointer up after pointer down on low thumb [ngsld-88]', 0, 20],
			['should emit dragEnd when pointer up after pointer down on high thumb [ngsld-90]', 1, 80],
		])('range: %s', async (_title, index, at) => {
			const rendered = await range();
			await press(rendered, index, at);
			await finish(rendered, at);
			expect(dragging()).toBe(false);
			expect(committed(rendered)).toEqual([]);
		});

		it('should emit dragStart only once when pressing directly on a thumb [ngsld-86]', async () => {
			const rendered = await range();
			await press(rendered, 0, 20);
			expect(dragging()).toBe(true);
			pointer('pointermove', document, x(30));
			pointer('pointermove', document, x(40));
			await finish(rendered, 40);
			expect(dragged(rendered)).toEqual([
				{ value: [30, 80], reason: 'drag', activeThumbIndex: 0 },
				{ value: [40, 80], reason: 'drag', activeThumbIndex: 0 },
			]);
			expect(committed(rendered)).toEqual([{ value: [40, 80], reason: 'drag' }]);
		});

		it('should emit events independently for each thumb [ngsld-92]', async () => {
			const rendered = await range();
			await press(rendered, 0, 20);
			pointer('pointermove', document, x(30));
			await finish(rendered, 30);
			await press(rendered, 1, 80);
			pointer('pointermove', document, x(70));
			await finish(rendered, 70);
			expect(dragged(rendered).map(({ activeThumbIndex }) => activeThumbIndex)).toEqual([0, 1]);
			expect(committed(rendered)).toEqual([
				{ value: [30, 80], reason: 'drag' },
				{ value: [30, 70], reason: 'drag' },
			]);
		});

		it('should hand the drag events to the low thumb when stacked mid-track thumbs are dragged down [ngsld-81]', async () => {
			const rendered = await range([50, 50]);
			await press(rendered, 1, 50);
			pointer('pointermove', document, x(40));
			await finish(rendered, 40);
			expect(dragged(rendered)).toEqual([{ value: [40, 40], reason: 'drag', activeThumbIndex: 1 }]);
			expect(committed(rendered)).toEqual([{ value: [40, 40], reason: 'drag' }]);
		});

		it('should emit drag events on the thumb that moves when stacked at the maximum [ngsld-82]', async () => {
			const rendered = await range([100, 100]);
			await press(rendered, 1, 100);
			expect(thumbInput(0)).toHaveFocus();
			pointer('pointermove', document, x(90));
			await finish(rendered, 90);
			expect(dragged(rendered)).toEqual([{ value: [90, 100], reason: 'drag', activeThumbIndex: 0 }]);
			expect(committed(rendered)).toEqual([{ value: [90, 100], reason: 'drag' }]);
		});

		it('should emit dragStart when pointer down on thumb [ngsld-164]', async () => {
			const rendered = await single();
			await press(rendered, 0, 50);
			expect(thumbOutputs()).toEqual([]);
			expect(dragging()).toBe(true);
			expect(dragged(rendered)).toEqual([]);
			await finish(rendered, 50);
		});

		it.each([
			['should emit dragEnd when pointer up after pointer down [ngsld-166]', 'pointerup'],
			['should emit dragEnd when pointer cancel after pointer down [ngsld-167]', 'pointercancel'],
		])('%s', async (_title, type) => {
			const rendered = await single();
			await press(rendered, 0, 50);
			await finish(rendered, 50, type);
			expect(dragging()).toBe(false);
			expect(committed(rendered)).toEqual([]);

			await press(rendered, 0, 50);
			pointer('pointermove', document, x(60));
			await finish(rendered, 60, type);
			expect(committed(rendered)).toEqual([{ value: 60, reason: 'drag' }]);
		});
	});

	describe('no focus origin', () => {
		it('range: should use touch focus origin when track is tapped [ngsld-52]', async () => {
			const rendered = await range();
			pointer('pointerdown', byTestId('control'), x(10), { pointerType: 'touch' });
			await rendered.update();
			expect(thumbInput(0)).toHaveFocus();
			expect(thumbInput(0).matches(':focus-visible')).toBe(false);
			expect(thumbs()[0]).not.toHaveAttribute('class');
			await finish(rendered, 10);
		});

		it('should use touch focus origin when track is tapped [ngsld-137]', async () => {
			const rendered = await single();
			pointer('pointerdown', byTestId('control'), x(10), { pointerType: 'touch' });
			await rendered.update();
			expect(thumbInput()).toHaveFocus();
			expect(thumbInput().matches(':focus-visible')).toBe(false);
			expect(thumbs()[0]).not.toHaveAttribute('class');
			await finish(rendered, 10);
		});

		it('should focus the thumb with touch origin on touch pointerdown [ngsld-174]', async () => {
			const rendered = await single();
			await press(rendered, 0, 50, 'touch');
			expect(thumbInput()).toHaveFocus();
			expect(thumbInput().matches(':focus-visible')).toBe(false);
			expect(thumbs()[0]).not.toHaveAttribute('class');
			await finish(rendered, 50);
		});
	});

	describe('no focusThumb method', () => {
		const template = `<div brnSliderRoot #slider="brnSliderRoot" [defaultValue]="value">
			<div brnSliderControl>@for (at of thumbs; track at) {<div brnSliderThumb #thumb="brnSliderThumb"></div>
				<button (click)="focus(slider, thumb)">Focus {{ at }}</button>}</div>
		</div>`;

		it.each([
			['should move focus to the thumb when focusThumb is called [ngsld-161]', 50, [0]],
			['should move focus to the requested thumb when focusThumb is called [ngsld-163]', [20, 80], [0, 1]],
		])('%s', async (_title, value, indexes) => {
			const focus = (slider: BrnSliderRoot, thumb: BrnSliderThumb) => {
				expect('focusThumb' in slider).toBe(false);
				thumb.input().nativeElement.focus();
			};
			await render(template, { imports, componentProperties: { value, thumbs: indexes, focus } });
			for (const index of indexes) {
				all('button')[index]?.click();
				expect(thumbInput(index)).toHaveFocus();
			}
		});
	});

	it('should set data-press on the thumb while it is pressed [ngsld-162]', async () => {
		const rendered = await single();
		await press(rendered, 0, 50);
		expect(thumbs()[0]).not.toHaveAttribute('data-press');
		expect(thumbs()[0]).toHaveAttribute('data-dragging', '');
		await finish(rendered, 50);
		expect(thumbs()[0]).not.toHaveAttribute('data-dragging');
	});
});

describe('BrnSlider differences from 1.x', () => {
	it('each thumb without a label is named by its position [ng-sld-6]', async () => {
		await range();
		expect([0, 1].map((index) => thumbInput(index).getAttribute('aria-label'))).toEqual([null, null]);
		expect([0, 1].map((index) => thumbInput(index).getAttribute('aria-valuetext'))).toEqual([
			'20 start range',
			'80 end range',
		]);
	});

	it('ticks are rendered when showTicks is set [ng-sld-11]', async () => {
		await render(
			`<div brnSliderRoot showTicks [defaultValue]="25"><div brnSliderControl style="position: relative; width: 100px; height: 20px">
				<div brnSliderThumb></div>
				@for (tick of ticks; track tick) {<span data-mark style="position: absolute" [style.inset-inline-start.%]="tick"></span>}
			</div></div>`,
			{ imports, componentProperties: { ticks: [0, 25, 100] } },
		);
		const control = one('[data-brn-slider-control]');
		const own = Array.from(control.children).filter((child) => !child.hasAttribute('data-mark'));
		expect(own).toEqual(thumbs());
		const start = control.getBoundingClientRect().left;
		const marks = all('[data-mark]').map((mark) => mark.getBoundingClientRect().left - start);
		expect(marks).toEqual([0, 25, 100]);
	});
});
