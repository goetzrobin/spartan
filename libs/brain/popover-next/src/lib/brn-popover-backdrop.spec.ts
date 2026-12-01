import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnCutoutPath } from './brn-popover-cutout';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [style.padding-left.px]="shift()" style="padding-top: 40px">
			<div brnPopover [modal]="true">
				<button
					brnPopoverTrigger
					data-testid="trigger"
					style="display: block; border: 0; padding: 0"
					[style.width.px]="size().width"
					[style.height.px]="size().height"
					[style.border-radius]="radius()"
				>
					Open
				</button>
				<div brnPopoverContent *brnPopoverPortal data-testid="content" style="width: 120px">Popup</div>
			</div>
		</div>
	`,
})
class BackdropHost {
	public readonly radius = signal('0');
	public readonly size = signal({ width: 80, height: 40 });
	public readonly shift = signal(40);
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function hit(x: number, y: number): string | null {
	const element = document.elementFromPoint(x, y);
	if (element === null) return null;
	if (element.hasAttribute('data-brn-popover-backdrop')) return 'backdrop';
	return element.closest('[data-testid]')?.getAttribute('data-testid') ?? 'page';
}

describe('brnCutoutPath', () => {
	it('shrinks oversized radii the way CSS does, so a 9999px pill gets half-height corners', () => {
		const rect = new DOMRect(10, 20, 120, 40);
		const corner = '9999px';
		const radii = { topLeft: corner, topRight: corner, bottomRight: corner, bottomLeft: corner };
		expect(brnCutoutPath(rect, radii, 800, 600)).toContain('A20 20 0 0 1 130 40');
	});
});

describe.each(brnChangeDetectionModes)('BrnPopover internal backdrop cut-out (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function open(setup: (host: BackdropHost) => void): Promise<ComponentFixture<BackdropHost>> {
		const fixture = TestBed.createComponent(BackdropHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		const trigger = get('trigger');
		trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
		expect(get('content')).toBeTruthy();
		return fixture;
	}

	it.each([
		{ shape: 'rounded rectangle', radius: '12px', width: 80, height: 40 },
		{ shape: 'pill', radius: '9999px', width: 120, height: 40 },
		{ shape: 'circle', radius: '50%', width: 40, height: 40 },
	])('follows the corners of a $shape trigger', async ({ radius, width, height }) => {
		await open((host) => {
			host.radius.set(radius);
			host.size.set({ width, height });
		});
		const box = get('trigger').getBoundingClientRect();
		expect(hit(box.left + 1, box.top + 1)).toBe('backdrop');
		expect(hit(box.right - 1, box.bottom - 1)).toBe('backdrop');
		expect(hit(box.left + width / 2, box.top + 2)).toBe('trigger');
		expect(hit(box.left + 2, box.top + height / 2)).toBe('trigger');
	});

	it('keeps the hole on the trigger when the trigger moves while open', async () => {
		const fixture = await open(() => undefined);
		const before = get('trigger').getBoundingClientRect();
		fixture.componentInstance.shift.set(240);
		await settle(fixture);
		const after = get('trigger').getBoundingClientRect();
		expect(after.left - before.left).toBe(200);
		expect(hit(after.left + after.width / 2, after.top + after.height / 2)).toBe('trigger');
		expect(hit(before.left + before.width / 2, before.top + before.height / 2)).toBe('backdrop');
	});
});
