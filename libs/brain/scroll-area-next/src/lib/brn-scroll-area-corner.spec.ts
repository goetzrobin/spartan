import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnScrollAreaImports } from '../index';
import { createHost } from './brn-scroll-area-host.test';
import { byTestId, settle, waitFor } from './brn-scroll-area-testing.test';

@Component({
	imports: [BrnScrollAreaImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnScrollArea>
			<div brnScrollAreaViewport style="width: 100px; height: 100px">
				<div style="width: 1000px; height: 1000px"></div>
			</div>
			<div brnScrollAreaScrollbar orientation="vertical" keepMounted style="width: 10px"></div>
			<div brnScrollAreaScrollbar orientation="horizontal" keepMounted style="height: 10px"></div>
			<div brnScrollAreaCorner data-testid="corner" [attr.aria-hidden]="null"></div>
		</div>
	`,
})
class CornerAriaOverride {}

describe('BrnScrollAreaCorner', () => {
	it('is hidden from the accessibility tree by default [sa-12]', async () => {
		const { fixture } = createHost((h) => {
			h.width.set(100);
			h.height.set(100);
			h.scrollbars.set([
				{ orientation: 'vertical', keepMounted: true, thumb: false, style: 'width: 10px' },
				{ orientation: 'horizontal', keepMounted: true, thumb: false, style: 'height: 10px' },
			]);
			h.corner.set(true);
		});
		await settle(fixture);
		expect(byTestId('corner')).toHaveAttribute('aria-hidden', 'true');
	});

	it('allows overriding aria-hidden [sa-13]', async () => {
		const fixture = TestBed.createComponent(CornerAriaOverride);
		await settle(fixture);
		expect(byTestId('corner')).not.toHaveAttribute('aria-hidden');
	});

	it('should apply correct corner size when both scrollbars are present [sa-14]', async () => {
		const { fixture } = createHost((h) => {
			h.scrollbars.set([
				{ orientation: 'vertical', thumb: false, style: 'width: 10px' },
				{ orientation: 'horizontal', thumb: false, style: 'height: 10px' },
			]);
			h.corner.set(true);
		});
		await settle(fixture);
		const corner = byTestId('corner');
		await waitFor(fixture, () => {
			const style = getComputedStyle(corner);
			expect({
				width: style.getPropertyValue('--scroll-area-corner-width'),
				height: style.getPropertyValue('--scroll-area-corner-height'),
			}).toEqual({ width: '10px', height: '10px' });
			const box = corner.getBoundingClientRect();
			expect({ width: box.width, height: box.height }).toEqual({ width: 10, height: 10 });
		});
	});
});
