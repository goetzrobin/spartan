import { NgZone, provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent } from '@testing-library/angular';
import { cdp } from 'vitest/browser';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, pointer, thumbInput, thumbs, x } from './brn-slider-testing.test';

function touchEvent(type: string, target: EventTarget, identifier: number, at: { x: number; y: number }): void {
	const touch = new Touch({ identifier, target, clientX: at.x, clientY: at.y });
	const ending = type === 'touchend' || type === 'touchcancel';
	target.dispatchEvent(
		new TouchEvent(type, {
			bubbles: true,
			cancelable: true,
			composed: true,
			changedTouches: [touch],
			touches: ending ? [] : [touch],
		}),
	);
}

async function renderCancelTestSlider() {
	const rendered = await renderSlider((h) => h.defaultValue.set(20));
	const elsewhere = document.createElement('div');
	document.body.append(elsewhere);
	return { ...rendered, control: byTestId('control'), elsewhere };
}

describe('BrnSlider touch fallbacks (Base UI)', () => {
	it('keeps a touch drag going after pointercancel and commits and ends it on touchcancel [sld-16]', async () => {
		const { host, update, control, elsewhere } = await renderCancelTestSlider();
		const next = { pointerId: 1, pointerType: 'touch' };
		pointer('pointerdown', control, x(40), next);
		touchEvent('touchstart', control, 1, x(40));
		pointer('pointercancel', document.body, x(40), next);
		touchEvent('touchmove', document.body, 1, x(70));
		expect(host.changes.at(-1)).toBe(70);
		touchEvent('touchcancel', document.body, 1, x(70));
		await update();
		expect(host.commits).toEqual([70]);
		expect(control).not.toHaveAttribute('data-dragging');
		const before = host.changes.length;
		const other = { pointerId: 2, pointerType: 'touch' };
		pointer('pointerdown', elsewhere, x(90), other);
		touchEvent('touchstart', elsewhere, 2, x(90));
		touchEvent('touchmove', document.body, 2, x(90));
		pointer('pointerup', elsewhere, x(90), { ...other, buttons: 0 });
		touchEvent('touchend', document.body, 2, x(90));
		expect(host.changes).toHaveLength(before);
		expect(host.commits).toHaveLength(1);
		elsewhere.remove();
	});

	it('keeps tracking a touch drag with touch listeners after the browser cancels the pointer [sld-65]', async () => {
		const { host, control, elsewhere } = await renderCancelTestSlider();
		elsewhere.remove();
		host.commits.length = 0;
		const next = { pointerId: 1, pointerType: 'touch' };
		pointer('pointerdown', control, x(50), next);
		touchEvent('touchstart', control, 1, x(50));
		pointer('pointercancel', control, x(50), next);
		touchEvent('touchmove', document.body, 1, x(70));
		touchEvent('touchend', document.body, 1, x(70));
		expect(host.commits).toEqual([70]);
	});

	it('commits a real touch track tap [sld-64]', async () => {
		const { host } = await renderSlider((h) => h.defaultValue.set(0));
		const rect = byTestId('control').getBoundingClientRect();
		const frame = window.frameElement?.getBoundingClientRect() ?? new DOMRect();
		const scale = frame.width / window.innerWidth || 1;
		const touchPoints = [
			{
				x: frame.left + (rect.left + rect.width / 2) * scale,
				y: frame.top + (rect.top + rect.height / 2) * scale,
			},
		];
		const session = cdp();
		await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints });
		await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		await expect.poll(() => host.commits.length).toBe(1);
		expect(host.commits[0]).toBe(50);
	});

	describe('dragging state', () => {
		it('should not apply data-dragging for click modality [sld-87]', async () => {
			const { update } = await renderSlider((h) => h.defaultValue.set(90));
			const control = byTestId('control');
			touchEvent('touchstart', control, 1, x(20));
			touchEvent('touchmove', document.body, 1, x(21));
			await update();
			expect(control).not.toHaveAttribute('data-dragging');
			touchEvent('touchend', document.body, 1, x(0));
		});

		it('should apply data-dragging for dragging modality [sld-88]', async () => {
			const { update } = await renderSlider((h) => h.defaultValue.set(90));
			const control = byTestId('control');
			touchEvent('touchstart', control, 1, x(20));
			touchEvent('touchmove', document.body, 1, x(200));
			touchEvent('touchmove', document.body, 1, x(200));
			await update();
			expect(control).not.toHaveAttribute('data-dragging');

			touchEvent('touchmove', document.body, 1, x(200));
			await update();
			expect(control).toHaveAttribute('data-dragging', '');

			touchEvent('touchend', document.body, 1, x(0));
			await update();
			expect(control).not.toHaveAttribute('data-dragging');
		});

		it('changes, focuses and commits on a touch that no pointer event came before', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(90));
			const control = byTestId('control');
			touchEvent('touchstart', control, 1, x(20));
			await update();
			expect(host.details.map(({ value, reason }) => ({ value, reason }))).toEqual([
				{ value: 20, reason: 'track-press' },
			]);
			expect(document.activeElement).toBe(thumbInput());

			touchEvent('touchmove', document.body, 1, x(40));
			touchEvent('touchend', document.body, 1, x(40));
			await update();
			expect(host.changes).toEqual([20, 40]);
			expect(host.commits).toEqual([40]);
		});

		it.each([1, 2])('starts over on touch %i when the end of touch 1 never arrived', async (identifier) => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(90));
			const control = byTestId('control');
			touchEvent('touchstart', control, 1, x(20));
			touchEvent('touchstart', control, identifier, x(60));
			await update();
			expect(host.changes).toEqual([20, 60]);
			expect(host.commits).toEqual([20]);

			touchEvent('touchmove', document.body, identifier, x(70));
			touchEvent('touchmove', document.body, identifier, x(70));
			await update();
			expect(host.changes).toEqual([20, 60, 70]);
			expect(control).not.toHaveAttribute('data-dragging');
			touchEvent('touchend', document.body, identifier, x(70));
			expect(host.commits).toEqual([20, 70]);
		});

		it.each(['mouse', 'touch'])(
			'counts each move once when a %s press ended without the listeners seeing it',
			async (first) => {
				const { host, update } = await renderSlider((h) => h.defaultValue.set(90));
				const control = byTestId('control');
				if (first === 'mouse') pointer('pointerdown', control, x(20), { pointerId: 1 });
				if (first === 'touch') touchEvent('touchstart', control, 1, x(20));
				host.disabled.set(true);
				await update();
				host.disabled.set(false);
				await update();
				host.cancelWhen.set(() => true);
				host.details.length = 0;

				if (first === 'mouse') pointer('pointerdown', control, x(30), { pointerId: 1 });
				if (first === 'touch') touchEvent('touchstart', control, 1, x(30));
				if (first === 'mouse') pointer('pointermove', document.body, x(40), { pointerId: 1 });
				if (first === 'touch') touchEvent('touchmove', document.body, 1, x(40));
				expect(host.details.map(({ value }) => value)).toEqual([30, 40]);
				if (first === 'mouse') pointer('pointerup', document.body, x(40), { pointerId: 1, buttons: 0 });
				if (first === 'touch') touchEvent('touchend', document.body, 1, x(40));
			},
		);

		it('moves the value to the finger when the touch lands on a thumb', async () => {
			const { host } = await renderSlider((h) => h.defaultValue.set(50));
			touchEvent('touchstart', thumbs()[0] ?? document.body, 1, x(52));
			expect(host.changes).toEqual([52]);
			touchEvent('touchend', document.body, 1, x(52));
		});

		it('drags the range with a touch that no pointer event came before', async () => {
			const { host, update } = await renderSlider((h) => {
				h.defaultValue.set([20, 60]);
				h.thumbCount.set(2);
				h.rangeDrag.set('range');
			});
			touchEvent('touchstart', byTestId('indicator'), 1, x(40));
			expect(host.changes).toEqual([]);
			for (const to of [45, 50, 55]) touchEvent('touchmove', document.body, 1, x(to));
			await update();
			expect(host.changes).toEqual([
				[25, 65],
				[30, 70],
				[35, 75],
			]);
			expect(byTestId('control')).toHaveAttribute('data-dragging', '');
			touchEvent('touchend', document.body, 1, x(55));
			expect(host.commits).toEqual([[35, 75]]);
		});

		it('starts on the touch that follows a prevented pointerdown', async () => {
			const { host, update } = await renderSlider((h) => h.defaultValue.set(90));
			const control = byTestId('control');
			const prevent = (event: Event) => {
				event.preventDefault();
			};
			control.parentElement?.addEventListener('pointerdown', prevent, { capture: true });
			pointer('pointerdown', control, x(20), { pointerId: 1, pointerType: 'touch' });
			expect(host.changes).toEqual([]);
			touchEvent('touchstart', control, 1, x(20));
			await update();
			expect(host.changes).toEqual([20]);
			touchEvent('touchend', document.body, 1, x(20));
		});

		it('emits a change of a touch and of a key inside the Angular zone', async () => {
			TestBed.configureTestingModule({ providers: [provideZoneChangeDetection()] });
			const zones: boolean[] = [];
			await renderSlider((h) => {
				h.defaultValue.set(90);
				h.cancelWhen.set(() => {
					zones.push(NgZone.isInAngularZone());
					return false;
				});
			});
			touchEvent('touchstart', byTestId('control'), 1, x(20));
			touchEvent('touchend', document.body, 1, x(20));
			expect(zones).toEqual([true]);
			fireEvent.keyDown(thumbInput(), { key: 'ArrowRight' });
			expect(zones).toEqual([true, true]);
		});
	});
});
