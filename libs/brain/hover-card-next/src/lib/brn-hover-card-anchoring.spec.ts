import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BrnSideSetting, brnPhysicalSide } from '@spartan-ng/brain/popover-next';
import { BrnHoverCardImports } from '../index';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<div brnHoverCard [open]="true" [side]="side()" sideCollision="none" alignCollision="none">
				<a brnHoverCardTrigger href="#" style="position: fixed; top: 300px; left: 400px">Trigger</a>
				<div brnHoverCardContent *brnHoverCardPortal data-testid="card">
					<div brnHoverCardViewport>
						<span *brnHoverCardViewportContent style="display: block; width: 120px; height: 40px">Content</span>
					</div>
				</div>
			</div>
		</div>
	`,
})
class Sided {
	public readonly side = signal<BrnSideSetting>('bottom');
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
}

const card = () => document.querySelector<HTMLElement>('[data-testid="card"]');

async function until(fixture: ComponentFixture<unknown>, check: () => boolean): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			expect(check()).toBe(true);
		},
		{ timeout: 3000, interval: 10 },
	);
}

const FROM_BOTTOM = { position: 'absolute', bottom: '0px', left: '0px' };
const FROM_RIGHT = { position: 'absolute', top: '0px', right: '0px' };

describe('BrnHoverCardViewport anchoring', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each([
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
	] as const)('anchors the card for side=$side in $dir mode [pc-107]', async ({ side, dir, expected }) => {
		const fixture = TestBed.createComponent(Sided);
		fixture.componentInstance.side.set(side);
		fixture.componentInstance.dir.set(dir);
		const positioner = () => card()?.parentElement ?? null;
		await until(fixture, () => positioner()?.getAttribute('data-side') === brnPhysicalSide(side, dir === 'rtl'));
		await until(fixture, () => (card()?.style.position ?? '') === (expected.position ?? ''));
		const element = card() as HTMLElement;
		expect({
			position: element.style.position,
			top: element.style.top,
			right: element.style.right,
			bottom: element.style.bottom,
			left: element.style.left,
		}).toEqual({ position: '', top: '', right: '', bottom: '', left: '', ...expected });
		fixture.destroy();
	});
});
