import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDrawerImports } from '../index';
import { need, settle } from './brn-drawer-testing.test';
import { firePointerAt, pointHitsAt } from './brn-drawer-viewport-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [(open)]="open">
			<div
				brnDrawerViewport
				*brnDrawerPortal
				data-testid="viewport"
				style="position: fixed; inset: 0 auto auto 0; width: 500px; height: 400px"
			>
				<div brnDrawerPopup data-testid="popup" style="width: 300px; height: 200px">Drawer</div>
			</div>
		</div>
	`,
})
class DragHost {
	public readonly open = signal(true);
}

const restores: (() => void)[] = [];

afterEach(() => {
	restores.splice(0).forEach((restore) => restore());
});

async function dragged(to: number): Promise<ComponentFixture<DragHost>> {
	const fixture = TestBed.createComponent(DragHost);
	await settle(fixture);
	const popup = need('popup');
	restores.push(pointHitsAt(() => popup));
	const viewport = need('viewport');
	firePointerAt(viewport, 'pointerdown', { x: 0, y: 100 });
	firePointerAt(viewport, 'pointermove', { x: 0, y: 100 });
	firePointerAt(viewport, 'pointermove', { x: 0, y: 100 + to });
	await settle(fixture);
	return fixture;
}

describe('BrnDrawerViewport drags that end without a pointerup, from Base UI useSwipeDismiss.ts', () => {
	it('decides a drag whose pointer is cancelled like a release', async () => {
		const fixture = await dragged(150);
		firePointerAt(need('viewport'), 'pointercancel', { x: 0, y: 250 });
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(false);
	});

	it('ends a drag at the move that no longer holds the button, counting the travel of that move', async () => {
		const fixture = await dragged(20);
		firePointerAt(need('viewport'), 'pointermove', { x: 0, y: 250, buttons: 0 });
		await settle(fixture);
		expect(fixture.componentInstance.open()).toBe(false);
	});
});
