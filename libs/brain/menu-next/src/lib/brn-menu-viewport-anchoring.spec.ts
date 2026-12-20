import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnSideSetting } from '@spartan-ng/brain/popover-next';
import { BrnMenuImports } from '../index';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div brnMenu [open]="true" [modal]="false" [side]="side()" sideCollision="none" alignCollision="none">
				<button brnMenuTrigger id="trigger" style="position: fixed; top: 300px; left: 400px">Trigger</button>
				<div brnMenuPopup *brnMenuPortal data-testid="popup">
					<div brnMenuViewport data-testid="viewport">
						<div *brnMenuViewportContent data-testid="content">Content</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class Open {
	public readonly side = signal<BrnSideSetting>('bottom');
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
}

const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const one = (selector: string) => document.querySelector<HTMLElement>(selector);
const previous = () => one('[data-previous]');

async function until(fixture: ComponentFixture<unknown>, check: () => boolean): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			expect(check()).toBe(true);
		},
		{ timeout: 4000, interval: 10 },
	);
}

type Anchoring = Partial<Record<'position' | 'top' | 'right' | 'bottom' | 'left', string>>;

const FROM_BOTTOM: Anchoring = { position: 'absolute', bottom: '0px', left: '0px' };
const FROM_RIGHT: Anchoring = { position: 'absolute', top: '0px', right: '0px' };

const SIDES: readonly { side: BrnSideSetting; dir: 'ltr' | 'rtl'; expected: Anchoring }[] = [
	{ side: 'top', dir: 'ltr', expected: FROM_BOTTOM },
	{ side: 'top', dir: 'rtl', expected: FROM_BOTTOM },
	{ side: 'bottom', dir: 'ltr', expected: {} },
	{ side: 'bottom', dir: 'rtl', expected: {} },
	{ side: 'left', dir: 'ltr', expected: FROM_RIGHT },
	{ side: 'left', dir: 'rtl', expected: FROM_RIGHT },
	{ side: 'right', dir: 'ltr', expected: {} },
	{ side: 'right', dir: 'rtl', expected: {} },
	{ side: 'inline-start', dir: 'ltr', expected: FROM_RIGHT },
	{ side: 'inline-start', dir: 'rtl', expected: {} },
	{ side: 'inline-end', dir: 'ltr', expected: {} },
	{ side: 'inline-end', dir: 'rtl', expected: FROM_RIGHT },
];

describe('BrnMenuViewport anchoring', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('renders children in the `current` container by default [menu-660]', async () => {
		const fixture = TestBed.createComponent(Open);
		await until(fixture, () => byTestId('content') !== null);
		const container = byTestId('content')?.closest('[data-current]');
		expect(container?.textContent?.trim()).toBe('Content');
		expect(previous()).toBeNull();
		const viewport = byTestId('viewport');
		expect(viewport?.hasAttribute('data-transitioning')).toBe(false);
		expect(viewport?.hasAttribute('data-activation-direction')).toBe(false);
		fixture.destroy();
	});

	it.each(SIDES)('anchors the popup for side=$side in $dir mode [menu-663]', async ({ side, dir, expected }) => {
		const fixture = TestBed.createComponent(Open);
		fixture.componentInstance.side.set(side);
		fixture.componentInstance.dir.set(dir);
		await until(fixture, () => one('[data-brn-popover-positioner]')?.getAttribute('data-side') === side);
		await until(fixture, () => (byTestId('popup')?.style.position ?? '') === (expected.position ?? ''));
		const popup = byTestId('popup') as HTMLElement;
		expect({
			position: popup.style.position,
			top: popup.style.top,
			right: popup.style.right,
			bottom: popup.style.bottom,
			left: popup.style.left,
		}).toEqual({ position: '', top: '', right: '', bottom: '', left: '', ...expected });
		fixture.destroy();
	});
});
