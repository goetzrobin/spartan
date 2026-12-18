import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnAlignCollision, BrnSideCollision } from '@spartan-ng/brain/popover-next';
import { BrnMenuImports } from '../index';
import { centre, find, get, hover, pointer, settle, until } from './brn-menu-testing.test';

const WIDE_POPUP = '80vw';
const HOVER_SETTLE_MS = 300;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false">
			<button brnMenuTrigger style="position: fixed; top: 0; left: 0">Actions</button>
			<div brnMenuPopup *brnMenuPortal style="width: 80px">
				<ng-container
					brnSubmenu
					[open]="submenuOpen()"
					[sideCollision]="sideCollision()"
					[alignCollision]="alignCollision()"
				>
					<div brnSubmenuTrigger data-testid="submenu-trigger">More</div>
					<div
						brnMenuPopup
						*brnMenuPortal
						data-testid="submenu"
						style="display: block; height: 24px"
						[style.width]="wideWidth"
					></div>
				</ng-container>
			</div>
		</div>
	`,
})
class SubmenuHost {
	public readonly sideCollision = signal<BrnSideCollision | undefined>(undefined);
	public readonly alignCollision = signal<BrnAlignCollision | undefined>(undefined);
	public readonly submenuOpen = signal<boolean | undefined>(true);
	public readonly wideWidth = WIDE_POPUP;
}

const positioner = (id: string) => get(id).parentElement ?? get(id);

describe('BrnMenu submenu collision avoidance', () => {
	let fixture: ComponentFixture<SubmenuHost>;

	beforeEach(() => {
		fixture = TestBed.createComponent(SubmenuHost);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('uses the popup default for a submenu [menu-465]', async () => {
		await until(fixture, () => {
			expect(positioner('submenu').getAttribute('data-side')).toBe('bottom');
		});
	});

	it('uses the collisionAvoidance prop over the default [menu-466]', async () => {
		fixture.componentInstance.sideCollision.set('none');
		fixture.componentInstance.alignCollision.set('none');
		await until(fixture, () => {
			expect(positioner('submenu').getAttribute('data-side')).toBe('inline-end');
		});
	});

	it('places a submenu that fits on neither inline side below its trigger', async () => {
		await until(fixture, () => {
			expect(positioner('submenu').getAttribute('data-side')).toBe('bottom');
		});
		expect(get('submenu').getAttribute('data-side')).toBe('bottom');
		const trigger = get('submenu-trigger').getBoundingClientRect();
		const popup = positioner('submenu').getBoundingClientRect();
		expect(Math.round(popup.top)).toBe(Math.round(trigger.bottom));
		expect(popup.left).toBeLessThan(trigger.right);
		expect(popup.right).toBeGreaterThan(trigger.left);
	});

	it('keeps a hover-opened submenu open while the pointer moves down into it', async () => {
		fixture.componentInstance.submenuOpen.set(undefined);
		await settle(fixture);
		const trigger = get('submenu-trigger');
		hover(trigger);
		await until(fixture, () => {
			expect(find('submenu')).not.toBeNull();
			expect(positioner('submenu').getAttribute('data-side')).toBe('bottom');
		});

		const submenu = get('submenu');
		pointer('pointerleave', trigger, centre(submenu), submenu);
		hover(submenu, trigger);
		await settle(fixture, HOVER_SETTLE_MS);
		expect(find('submenu')).toBe(submenu);
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
	});
});
