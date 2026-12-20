import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerSnapPoint, type BrnDrawerSnapPointChangeDetails } from '../index';
import { need, settle, simulateTimedSwipe } from './brn-drawer-testing.test';
import { pointHitsAt } from './brn-drawer-viewport-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnDrawer
			[open]="true"
			(openChange)="opens.push($event)"
			[snapPoints]="snapPoints()"
			[defaultSnapPoint]="defaultSnapPoint()"
			[snapToSequentialPoints]="sequential()"
			(snapPointChangeDetails)="details($event)"
		>
			<div
				brnDrawerViewport
				*brnDrawerPortal
				data-testid="viewport"
				style="position: fixed; inset: 0 auto auto 0; width: 500px; height: 400px"
			>
				@if (withPopup()) {
					<div brnDrawerPopup data-testid="popup" style="width: 200px; height: 300px">Drawer</div>
				}
			</div>
		</div>
	`,
})
class GuardHost {
	public readonly snapPoints = signal<readonly BrnDrawerSnapPoint[]>(['100px', '200px']);
	public readonly defaultSnapPoint = signal<BrnDrawerSnapPoint | undefined>(undefined);
	public readonly sequential = signal(false);
	public readonly withPopup = signal(true);
	public readonly opens: boolean[] = [];
	public readonly snapChanges: (BrnDrawerSnapPoint | null)[] = [];

	details(details: BrnDrawerSnapPointChangeDetails): void {
		this.snapChanges.push(details.snapPoint);
		if (details.snapPoint === null) details.cancel();
	}
}

const restores: (() => void)[] = [];

afterEach(() => {
	restores.splice(0).forEach((restore) => restore());
});

async function render(setup: (host: GuardHost) => void) {
	const fixture = TestBed.createComponent(GuardHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

describe('BrnDrawerViewport snap point guards, from Base UI DrawerViewport.test.tsx', () => {
	it('does not start swipe dismissal when closing the snap point is canceled [drw-174]', async () => {
		const fixture = await render((host) => {
			host.defaultSnapPoint.set('100px');
			host.sequential.set(true);
		});
		const popup = need('popup');
		const releaseAttributes: string[] = [];
		const observer = new MutationObserver((records) => {
			records.forEach((record) => {
				if (record.attributeName !== null) releaseAttributes.push(record.attributeName);
			});
		});
		observer.observe(popup, { attributeFilter: ['data-ending-style', 'data-swipe-dismiss'], attributes: true });
		restores.push(
			pointHitsAt(() => popup),
			() => observer.disconnect(),
		);

		await simulateTimedSwipe(fixture, need('viewport'), [
			{ type: 'down', x: 100, y: 10, time: 1000 },
			{ type: 'move', x: 100, y: 30, time: 1050 },
			{ type: 'move', x: 100, y: 80, time: 1100 },
			{ type: 'up', x: 100, y: 100, time: 1120 },
		]);
		await settle(fixture);

		expect(fixture.componentInstance.snapChanges).toContain(null);
		expect(fixture.componentInstance.opens).toEqual([]);
		expect(releaseAttributes).toEqual([]);
		expect(popup).not.toHaveAttribute('data-ending-style');
		expect(popup).not.toHaveAttribute('data-swipe-dismiss');
	});

	it('ignores swipe input until a popup is mounted [drw-181]', async () => {
		const fixture = await render((host) => {
			host.snapPoints.set([]);
			host.withPopup.set(false);
		});
		const viewport = need('viewport');
		restores.push(pointHitsAt(() => viewport));

		await simulateTimedSwipe(fixture, viewport, [
			{ type: 'down', x: 0, y: 0, time: 1000 },
			{ type: 'move', x: 0, y: 100, time: 1100 },
			{ type: 'up', x: 0, y: 100, time: 1200 },
		]);
		await settle(fixture);

		expect(fixture.componentInstance.opens).toEqual([]);
	});
});
