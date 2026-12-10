import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { cdp } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { find, get, settle, wait } from './brn-dialog-testing';

interface TouchPoint {
	x: number;
	y: number;
	id: number;
}

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside" style="position: fixed; top: 40px; left: 40px; width: 120px; height: 120px">
			Outside
		</button>
		<div
			brnDialog
			defaultOpen
			[modal]="false"
			(openChange)="opens.push($event)"
			(openChangeDetails)="reasons.push($event.reason)"
		>
			<div brnDialogContent *brnDialogPortal data-testid="dialog" style="position: fixed; top: 300px; left: 300px">
				Dialog
			</div>
		</div>
	`,
})
class Host {
	public readonly opens: boolean[] = [];
	public readonly reasons: string[] = [];
}

describe('BrnDialog and several fingers outside it', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
		expect(get('dialog')).not.toBeNull();
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function touch(type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', points: TouchPoint[]) {
		const frame = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0 };
		const scale = frame instanceof DOMRect && window.innerWidth > 0 ? frame.width / window.innerWidth : 1;
		await cdp().send('Input.dispatchTouchEvent', {
			type,
			touchPoints: points.map((point) => ({
				x: frame.left + point.x * scale,
				y: frame.top + point.y * scale,
				id: point.id,
			})),
		});
	}

	async function expectStillOpen(): Promise<void> {
		await wait(50);
		await settle(fixture);
		expect(find('dialog')).not.toBeNull();
		expect(host.opens).toEqual([]);
	}

	it('closes on a tap with one finger, the case the tests below differ from', async () => {
		await touch('touchStart', [{ x: 50, y: 50, id: 1 }]);
		await touch('touchEnd', []);
		await wait(50);
		await settle(fixture);
		expect(find('dialog')).toBeNull();
		expect(host.opens).toEqual([false]);
	});

	it('stays open when one of two fingers is lifted while the other is still down [dlg-44]', async () => {
		const seen: string[] = [];
		get('outside').addEventListener('touchstart', (event) => seen.push(`start:${event.touches.length}`));
		await touch('touchStart', [
			{ x: 50, y: 50, id: 1 },
			{ x: 70, y: 70, id: 2 },
		]);
		await touch('touchMove', [
			{ x: 50, y: 56, id: 1 },
			{ x: 70, y: 70, id: 2 },
		]);
		await touch('touchEnd', [{ x: 70, y: 70, id: 2 }]);
		expect(seen.at(-1)).toBe('start:2');
		await expectStillOpen();
		await touch('touchCancel', []);
	});

	it('stays open when two fingers are lifted together [dlg-45]', async () => {
		await touch('touchStart', [
			{ x: 50, y: 50, id: 1 },
			{ x: 70, y: 70, id: 2 },
		]);
		await touch('touchMove', [
			{ x: 50, y: 56, id: 1 },
			{ x: 70, y: 76, id: 2 },
		]);
		await touch('touchEnd', []);
		await expectStillOpen();
	});

	it('closes as soon as one finger drags past the dismissal distance, as an outside press [dlg-47]', async () => {
		await touch('touchStart', [{ x: 50, y: 50, id: 1 }]);
		await touch('touchMove', [{ x: 50, y: 70, id: 1 }]);
		await expect.poll(() => find('dialog')).toBeNull();
		expect(host.opens).toEqual([false]);
		expect(host.reasons).toEqual(['outside-press']);
		await touch('touchEnd', []);
	});

	it('stays open when two fingers drag past the dismissal distance [dlg-46]', async () => {
		await touch('touchStart', [
			{ x: 50, y: 50, id: 1 },
			{ x: 70, y: 70, id: 2 },
		]);
		await touch('touchMove', [
			{ x: 50, y: 70, id: 1 },
			{ x: 70, y: 90, id: 2 },
		]);
		await expectStillOpen();
		await touch('touchCancel', []);
	});
});
