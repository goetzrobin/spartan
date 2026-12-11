import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding: 120px 200px">
			<div brnPopover>
				<button brnPopoverTrigger id="trigger" style="display: block; width: 80px; height: 30px">Open</button>
				<div brnPopoverContent *brnPopoverPortal data-testid="content" style="width: 160px; height: 60px">
					<button data-testid="inside">Inside</button>
				</div>
			</div>
		</div>
	`,
})
class FirstFrameHost {}

const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

function aheadOfChangeDetection(): Promise<void> {
	return new Promise<void>((resolve) => {
		setTimeout(resolve);
		requestAnimationFrame(() => {
			resolve();
		});
	});
}

function press(element: HTMLElement | null): void {
	element?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }));
	element?.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0 }));
	element?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

describe.each(brnChangeDetectionModes)('BrnPopover first frame (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<FirstFrameHost>;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(FirstFrameHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	function expectBelowTrigger(): void {
		const popup = content()?.getBoundingClientRect();
		const anchor = document.getElementById('trigger')?.getBoundingClientRect();
		expect(content()?.parentElement?.style.transform).toMatch(/^translate\(/);
		expect(Math.abs((popup?.top ?? 0) - (anchor?.bottom ?? 0))).toBeLessThan(2);
		const centre = (rect: DOMRect | undefined) => (rect?.left ?? 0) + (rect?.width ?? 0) / 2;
		expect(Math.abs(centre(popup) - centre(anchor))).toBeLessThan(2);
	}

	it('places the popup by the end of the task that opens it, so no frame shows it in the page corner', async () => {
		const nextTask = aheadOfChangeDetection();
		press(document.getElementById('trigger'));
		await nextTask;
		expect(content()).not.toBeNull();
		expectBelowTrigger();
	});

	it('places the popup again in the opening task after it was closed and opened', async () => {
		const trigger = document.getElementById('trigger');
		press(trigger);
		await settle(fixture);
		press(trigger);
		await settle(fixture);
		expect(content()).toBeNull();
		const nextTask = aheadOfChangeDetection();
		press(trigger);
		await nextTask;
		expectBelowTrigger();
	});
});
