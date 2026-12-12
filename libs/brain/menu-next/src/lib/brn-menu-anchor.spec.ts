import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, wait } from './brn-menu-testing';

const DISMISS_SETTLE_MS = 100;
const ANCHOR_TOLERANCE = 12;

type AnchorChoice = 'a' | 'b' | 'element' | 'virtual' | 'none';
type ClaimEvent = 'pointerdown' | 'mousedown' | 'click';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #anchorA data-testid="anchor-a" style="position: fixed; top: 100px; left: 200px; width: 50px; height: 30px">
			Anchor A
		</div>
		<button
			#anchorB
			type="button"
			data-testid="anchor-b"
			style="position: fixed; top: 220px; left: 200px; width: 50px; height: 30px"
			(pointerdown)="claim('pointerdown')"
			(mousedown)="claim('mousedown')"
			(click)="claim('click')"
		>
			Anchor B
		</button>
		<div data-testid="unrelated" style="position: fixed; top: 20px; left: 20px; width: 50px; height: 30px">
			Unrelated
		</div>
		<div
			brnMenu
			[modal]="false"
			side="bottom"
			align="start"
			[open]="open()"
			[anchor]="
				choice() === 'a'
					? anchorA
					: choice() === 'b'
						? anchorB
						: choice() === 'element'
							? element()
							: choice() === 'virtual'
								? virtual
								: null
			"
			(openChange)="open.set($event)"
		>
			<button brnMenuTrigger data-testid="trigger" style="position: fixed; top: 320px; left: 20px">Open</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu" style="width: 120px">
				<div brnMenuItem>1</div>
				<div brnMenuItem>2</div>
			</div>
		</div>
	`,
})
class AnchorHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly choice = signal<AnchorChoice>('a');
	public readonly claimOn = signal<ClaimEvent | null>(null);
	public readonly element = signal<HTMLElement | null>(null);
	public readonly virtual = {
		getBoundingClientRect: () => new DOMRect(200, 100, 0, 0),
	};

	public claim(event: ClaimEvent): void {
		if (this.claimOn() === event) this.choice.set('b');
	}
}

const positioner = () => get('menu').parentElement ?? get('menu');

function press(target: HTMLElement): void {
	const init = { bubbles: true, composed: true, button: 0 };
	target.dispatchEvent(new PointerEvent('pointerdown', init));
	target.dispatchEvent(new MouseEvent('mousedown', init));
}

function release(target: HTMLElement): void {
	const init = { bubbles: true, composed: true, button: 0 };
	target.dispatchEvent(new PointerEvent('pointerup', init));
	target.dispatchEvent(new MouseEvent('mouseup', init));
	target.dispatchEvent(new MouseEvent('click', init));
}

function expectAnchoredTo(anchor: HTMLElement, other: HTMLElement): void {
	const top = get('menu').getBoundingClientRect().top;
	expect(top - anchor.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(0);
	expect(top - anchor.getBoundingClientRect().bottom).toBeLessThan(ANCHOR_TOLERANCE);
	expect(Math.abs(top - other.getBoundingClientRect().bottom)).toBeGreaterThan(ANCHOR_TOLERANCE);
}

async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			check();
		},
		{ timeout: 3000, interval: 10 },
	);
}

describe('BrnMenu anchor', () => {
	let fixture: ComponentFixture<AnchorHost>;
	let host: AnchorHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(AnchorHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openMenu(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(positioner().style.transform).not.toBe('');
		});
	}

	async function dismissSettle(): Promise<void> {
		await wait(DISMISS_SETTLE_MS);
		await settle(fixture);
	}

	describe('prop: anchor', () => {
		it('should be placed near the specified element when a ref is passed [menu-473]', async () => {
			host.open.set(true);
			const anchor = get('anchor-a').getBoundingClientRect();
			await until(fixture, () => {
				expect(positioner().style.transform).toBe(`translate(${anchor.left}px, ${anchor.bottom}px)`);
			});
		});

		it('should be placed near the specified element when an element is passed [menu-474]', async () => {
			host.element.set(get('anchor-b'));
			host.choice.set('element');
			host.open.set(true);
			const anchor = get('anchor-b').getBoundingClientRect();
			await until(fixture, () => {
				expect(positioner().style.transform).toBe(`translate(${anchor.left}px, ${anchor.bottom}px)`);
			});
		});

		it('should be placed at the specified position [menu-476]', async () => {
			host.choice.set('virtual');
			host.open.set(true);
			await until(fixture, () => {
				expect(positioner().style.transform).toBe('translate(200px, 100px)');
			});
		});

		it('should react to the anchor changing from a ref to undefined and back [menu-478]', async () => {
			host.open.set(true);
			const anchor = get('anchor-a').getBoundingClientRect();
			await until(fixture, () => {
				expect(positioner().style.transform).toBe(`translate(${anchor.left}px, ${anchor.bottom}px)`);
			});

			host.choice.set('none');
			const trigger = get('trigger').getBoundingClientRect();
			await until(fixture, () => {
				expect(positioner().style.transform).toBe(`translate(${Math.floor(trigger.left)}px, ${trigger.bottom}px)`);
			});

			host.choice.set('a');
			await until(fixture, () => {
				expect(positioner().style.transform).toBe(`translate(${anchor.left}px, ${anchor.bottom}px)`);
			});
		});
	});

	describe('Menu anchor claimed during a press', () => {
		it.each(['pointerdown', 'mousedown'] as const)(
			'should keep the menu open when the anchor is claimed on %s [ngmenu-24]',
			async (claimOn) => {
				host.choice.set('none');
				host.claimOn.set(claimOn);
				await openMenu();
				const before = get('menu');

				press(get('anchor-b'));
				fixture.detectChanges();
				await Promise.resolve();
				release(get('anchor-b'));
				await dismissSettle();

				expect(find('menu')).toBe(before);
				expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);
				await until(fixture, () => {
					expectAnchoredTo(get('anchor-b'), get('anchor-a'));
				});
			},
		);

		it('should dismiss the menu when a template-bound anchor is claimed within a single frame [ngmenu-25]', async () => {
			host.choice.set('none');
			host.claimOn.set('pointerdown');
			await openMenu();

			press(get('anchor-b'));
			release(get('anchor-b'));
			await dismissSettle();

			expect(find('menu')).toBeNull();
		});

		it('should dismiss the menu when the anchor is only claimed on click [ngmenu-27]', async () => {
			host.choice.set('none');
			host.claimOn.set('click');
			await openMenu();

			press(get('anchor-b'));
			fixture.detectChanges();
			await Promise.resolve();
			release(get('anchor-b'));
			await dismissSettle();

			expect(find('menu')).toBeNull();
		});
	});

	describe('Menu moving anchor', () => {
		it('should treat the new anchor as inside once it is bound [ngmenu-29]', async () => {
			await openMenu();
			host.choice.set('b');
			await until(fixture, () => {
				expectAnchoredTo(get('anchor-b'), get('anchor-a'));
			});

			await userEvent.click(get('anchor-b'));
			await dismissSettle();
			expect(find('menu')).not.toBeNull();
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);
		});

		it('should treat the previous anchor as outside once the anchor moves [ngmenu-30]', async () => {
			await openMenu();
			await userEvent.click(get('anchor-a'));
			await dismissSettle();
			expect(find('menu')).not.toBeNull();

			host.choice.set('b');
			await until(fixture, () => {
				expectAnchoredTo(get('anchor-b'), get('anchor-a'));
			});
			await userEvent.click(get('anchor-a'));
			await dismissSettle();
			expect(find('menu')).toBeNull();
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
		});

		it('should fall back to the trigger when the anchor is unset while open [ngmenu-31]', async () => {
			await openMenu();
			const before = get('menu');
			expectAnchoredTo(get('anchor-a'), get('trigger'));

			host.choice.set('none');
			await until(fixture, () => {
				expectAnchoredTo(get('trigger'), get('anchor-a'));
			});
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);
			expect(get('menu')).toBe(before);
		});
	});

	describe('Menu anchor element', () => {
		it('should not dismiss the menu when the anchor element is clicked [ngmenu-34]', async () => {
			await openMenu();
			await userEvent.click(get('anchor-a'));
			await dismissSettle();
			expect(find('menu')).not.toBeNull();
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);
		});

		it('should still dismiss the menu when an unrelated element is clicked [ngmenu-35]', async () => {
			await openMenu();
			await userEvent.click(get('unrelated'));
			await dismissSettle();
			expect(find('menu')).toBeNull();
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
		});
	});
});
