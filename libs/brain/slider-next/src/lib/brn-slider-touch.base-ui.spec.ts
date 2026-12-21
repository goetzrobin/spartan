import { cdp } from 'vitest/browser';
import { renderSlider } from './brn-slider-host.test';
import { byTestId, pointer, thumbInput, x } from './brn-slider-testing.test';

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
	});
});
