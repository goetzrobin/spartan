import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false" style="position: fixed; top: 0; left: 200px">
			<button
				brnMenuTrigger
				data-testid="anchor"
				style="display: block; width: 72px; height: 36px; box-sizing: border-box; padding: 0; border: 0"
			>
				Anchor
			</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				@if (viewport()) {
					<div brnMenuViewport style="width: 120px; height: 40px">
						<span *brnMenuViewportContent>Content</span>
					</div>
				} @else {
					<div style="width: 52px; height: 24px"></div>
				}
			</div>
		</div>
	`,
})
class PositionedHost {
	public readonly viewport = signal(false);
}

async function placed(
	fixture: ComponentFixture<PositionedHost>,
	left: number,
	width: number,
	by: 'transform' | 'left-top',
): Promise<void> {
	await until(fixture, () => {
		const positioner = get('popup').parentElement;
		const style = positioner?.style;
		if (by === 'left-top') {
			expect([style?.left, style?.top, style?.transform]).toEqual([`${left}px`, '36px', '']);
		} else {
			expect([style?.transform, style?.left, style?.top]).toEqual([`translate(${left}px, 36px)`, '0px', '0px']);
		}
		expect(positioner?.offsetWidth).toBe(width);
	});
}

describe('BrnMenuViewport positioning', () => {
	it('uses top/left positioning with Viewport [menu-678]', async () => {
		const fixture = TestBed.createComponent(PositionedHost);
		fixture.componentInstance.viewport.set(true);
		await settle(fixture, 20);
		await placed(fixture, 176, 120, 'left-top');
		fixture.destroy();
	});

	it('updates positioning when Viewport mounts and unmounts [menu-679]', async () => {
		const fixture = TestBed.createComponent(PositionedHost);
		await settle(fixture, 20);
		await placed(fixture, 210, 52, 'transform');
		fixture.componentInstance.viewport.set(true);
		await settle(fixture);
		await placed(fixture, 176, 120, 'left-top');
		fixture.componentInstance.viewport.set(false);
		await settle(fixture);
		await placed(fixture, 210, 52, 'transform');
		fixture.destroy();
	});
});
