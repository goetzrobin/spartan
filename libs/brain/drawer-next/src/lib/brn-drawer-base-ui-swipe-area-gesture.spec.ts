import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopover, toBrnTriggerId } from '@spartan-ng/brain/popover-next';
import { BrnDrawerImports } from '../index';
import { nextMacrotask, pointer, pressOutside, step, swipeUp, until } from './brn-drawer-swipe-area-testing.test';
import { find, need, settle } from './brn-drawer-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawerProvider>
			<div brnDrawerIndent data-testid="indent"></div>
			<div
				brnDrawer
				#drawer
				[open]="open()"
				[keepMounted]="keepMounted()"
				[initialFocus]="false"
				(openChange)="changes.push($event)"
			>
				<div
					brnDrawerSwipeArea
					data-testid="swipe-area"
					[id]="areaId()"
					[disabled]="disabled()"
					style="position: fixed; bottom: 0; left: 0; width: 100%; height: 40px"
				></div>
				<div brnDrawerViewport *brnDrawerPortal>
					<div
						brnDrawerPopup
						data-testid="popup"
						style="position: fixed; bottom: 0; left: 0; width: 100%; height: 100px"
					>
						Drawer
					</div>
				</div>
			</div>
		</div>
	`,
})
class GestureHost {
	public readonly popover = viewChild.required('drawer', { read: BrnPopover });
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly keepMounted = signal(false);
	public readonly disabled = signal(false);
	public readonly areaId = signal<string | undefined>(undefined);
	public readonly changes: boolean[] = [];
}

describe('BrnDrawerSwipeArea gesture state, from Base UI DrawerSwipeArea.test.tsx', () => {
	let fixture: ComponentFixture<GestureHost>;
	let host: GestureHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(GestureHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function dragOpen(toY: number): Promise<void> {
		const area = need('swipe-area');
		pointer(area, 'pointerdown', { x: 0, y: 100 }, 1, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 0, y: 99 }, 17, { buttons: 1 });
		await step(fixture);
		pointer(area, 'pointermove', { x: 0, y: toY }, 33, { buttons: 1 });
		await settle(fixture);
	}

	it('does not apply or close swipe state when a controlled parent rejects opening [drw-82]', async () => {
		host.open.set(false);
		host.keepMounted.set(true);
		await settle(fixture);
		await swipeUp(fixture, 120, 110, { timeStepMs: 1000 });
		await settle(fixture);

		expect(host.changes).toContain(true);
		expect(host.changes).not.toContain(false);
		expect(need('popup')).not.toHaveAttribute('data-swiping');
		expect(need('popup').style.getPropertyValue('--drawer-swipe-movement-y')).toBe('0px');
	});

	it('cancels an active opening gesture when the swipe area becomes disabled [drw-83]', async () => {
		await dragOpen(60);
		expect(need('popup')).toHaveAttribute('data-swiping', '');
		expect(Number(need('indent').style.getPropertyValue('--drawer-swipe-progress'))).toBeGreaterThan(0);

		host.disabled.set(true);
		await settle(fixture);
		expect(need('indent').style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(need('popup')).not.toHaveAttribute('data-swiping');
		expect(need('swipe-area')).toHaveAttribute('data-disabled', '');

		pressOutside();
		await until(fixture, () => find('popup') === null);
	});

	it('keeps the drawer open when the release click follows a mid-gesture disable [drw-84]', async () => {
		await dragOpen(40);
		expect(need('popup')).toHaveAttribute('data-open', '');

		host.disabled.set(true);
		await settle(fixture);
		const releaseClick = new MouseEvent('click', { bubbles: true, detail: 1 });
		Object.defineProperty(releaseClick, 'pointerType', { value: 'mouse' });
		document.body.dispatchEvent(releaseClick);
		await nextMacrotask(fixture);
		expect(need('popup')).toHaveAttribute('data-open', '');

		pressOutside();
		await until(fixture, () => find('popup') === null);
	});

	it('follows a swipe area id change [drw-87]', async () => {
		host.areaId.set('first');
		await settle(fixture);
		const area = need('swipe-area');
		const triggers = () => host.popover().owner().triggers();
		expect(triggers().get(toBrnTriggerId('first'))?.element).toBe(area);

		host.areaId.set('second');
		await settle(fixture);
		expect(triggers().get(toBrnTriggerId('first'))).toBeUndefined();
		expect(triggers().get(toBrnTriggerId('second'))?.element).toBe(area);
		expect(triggers().size).toBe(1);
	});
});
