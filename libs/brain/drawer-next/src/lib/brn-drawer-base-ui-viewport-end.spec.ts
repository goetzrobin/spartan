import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerChangeDetails, type BrnDrawerSnapPoint } from '../index';
import { need, settle } from './brn-drawer-testing.test';
import { firePointerAt, pointHitsAt } from './brn-drawer-viewport-testing.test';

const VIEWPORT = 'position: fixed; inset: 0';
const POPUP = 'position: fixed; top: 0; left: 0; width: 300px; height: 200px';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span data-testid="outside">Outside</span>
		@if (shown()) {
			<div
				brnDrawer
				[open]="open()"
				(openChangeDetails)="changed($event)"
				[snapPoints]="snapPoints()"
				[keepMounted]="keepMounted()"
				swipeDirection="down"
			>
				<div brnDrawerViewport *brnDrawerPortal data-testid="viewport" style="${VIEWPORT}">
					<div brnDrawerBackdrop data-testid="backdrop"></div>
					@if (popupShown()) {
						<div brnDrawerPopup data-testid="popup" style="${POPUP}">
							<div brnDrawerContent data-testid="content">Content</div>
							<button type="button" data-testid="button">Action</button>
							<input type="range" data-testid="range" />
							<button brnDrawerClose data-testid="close">Close</button>
						</div>
					}
				</div>
			</div>
		}
	`,
})
class EndHost {
	public readonly shown = signal(true);
	public readonly open = signal(true);
	public readonly popupShown = signal(true);
	public readonly keepMounted = signal(false);
	public readonly snapPoints = signal<readonly BrnDrawerSnapPoint[] | undefined>(undefined);
	public readonly changes: BrnDrawerChangeDetails[] = [];

	changed(details: BrnDrawerChangeDetails): void {
		this.changes.push(details);
		this.open.set(details.open);
	}
}

async function render(setup: (host: EndHost) => void = () => undefined) {
	const fixture = TestBed.createComponent(EndHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

const restores: (() => void)[] = [];

function hit(element: Element): void {
	restores.push(pointHitsAt(() => element));
}

afterEach(() => {
	for (const restore of restores.splice(0)) restore();
	vi.restoreAllMocks();
});

describe('BrnDrawerViewport ending and cleaning up a swipe, from Base UI DrawerViewport.test.tsx', () => {
	it('ends swipe drag when the primary mouse button is released mid-gesture [drw-180]', async () => {
		const fixture = await render();
		const viewport = need('viewport');
		const backdrop = need('backdrop');
		hit(need('popup'));

		firePointerAt(viewport, 'pointerdown', { x: 0, y: 0 });
		firePointerAt(viewport, 'pointermove', { x: 0, y: 8 });
		await settle(fixture);
		expect(backdrop).toHaveAttribute('data-swiping', '');

		firePointerAt(viewport, 'pointermove', { x: 0, y: 12, buttons: 2 });
		await settle(fixture);
		expect(backdrop).not.toHaveAttribute('data-swiping');

		firePointerAt(viewport, 'pointermove', { x: 0, y: 30, buttons: 0 });
		await settle(fixture);
		expect(backdrop).not.toHaveAttribute('data-swiping');
	});
});
