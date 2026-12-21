import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, type BrnDrawerChangeDetails, type BrnDrawerSnapPoint } from '../index';
import { settle } from './brn-drawer-testing.test';
import { fireTouch, pointHitsAt, type TouchPoint } from './brn-drawer-viewport-testing.test';
import type { BrnDrawerSwipeDirection } from './model/brn-drawer-model';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnDrawer
			[open]="open()"
			(openChangeDetails)="changed($event)"
			[keepMounted]="keepMounted()"
			[swipeDirection]="direction()"
			[snapPoints]="snapPoints()"
			(snapPointChange)="snapChanges.push($event)"
		>
			<div brnDrawerViewport *brnDrawerPortal data-testid="viewport" style="position: fixed; inset: 0">
				<div brnDrawerBackdrop data-testid="backdrop"></div>
				<div brnDrawerPopup data-testid="popup" style="position: fixed; top: 0; left: 0; width: 300px; height: 200px">
					<div [attr.data-brn-swipe-ignore]="outerIgnore()">
						<div
							data-testid="target"
							[attr.data-brn-swipe-ignore]="ignore()"
							[style.overflow-x]="overflowX()"
							[style.overflow-y]="overflowY()"
							style="max-height: 40px; width: 40px"
						>
							<div style="height: 120px; width: 120px">Content</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
export class TouchHost {
	public readonly open = signal(true);
	public readonly keepMounted = signal(false);
	public readonly direction = signal<BrnDrawerSwipeDirection>('down');
	public readonly snapPoints = signal<readonly BrnDrawerSnapPoint[] | undefined>(undefined);
	public readonly ignore = signal<string | null>(null);
	public readonly outerIgnore = signal<string | null>(null);
	public readonly overflowX = signal('visible');
	public readonly overflowY = signal('visible');
	public readonly changes: BrnDrawerChangeDetails[] = [];
	public readonly snapChanges: (BrnDrawerSnapPoint | null)[] = [];

	changed(details: BrnDrawerChangeDetails): void {
		this.changes.push(details);
		this.open.set(details.open);
	}
}

export async function render(setup: (host: TouchHost) => void = () => undefined) {
	const fixture = TestBed.createComponent(TouchHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

export const restores: (() => void)[] = [];

export function restoreAll(): void {
	for (const restore of restores.splice(0)) restore();
}

export const TOUCH_STEP_MS = 20;

export function swipe(target: HTMLElement, points: readonly TouchPoint[], start?: number): boolean[] {
	restores.push(pointHitsAt(() => target));
	fireTouch(target, 'touchstart', [{ clientX: 100, clientY: 100 }], true, start);
	return points.map((point, index) =>
		fireTouch(
			target,
			'touchmove',
			[point],
			true,
			start === undefined ? undefined : start + TOUCH_STEP_MS * (index + 1),
		),
	);
}

export function fakeOverflow(element: HTMLElement, axis: 'x' | 'y', scroll: number, client: number): void {
	const [scrollSize, clientSize] = axis === 'y' ? ['scrollHeight', 'clientHeight'] : ['scrollWidth', 'clientWidth'];
	Object.defineProperty(element, scrollSize, { value: scroll, configurable: true });
	Object.defineProperty(element, clientSize, { value: client, configurable: true });
}

export function closes(host: TouchHost): unknown[] {
	return host.changes.map((change) => [change.open, change.reason]);
}
