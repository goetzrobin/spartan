import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnHoverCardImports } from '@spartan-ng/brain/hover-card-next';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports } from '../index';

@Component({
	imports: [BrnHoverCardImports, BrnTooltipImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard style="display: block; margin: 150px">
			<a brnHoverCardTrigger href="#card" [delay]="0" [closeDelay]="40" data-testid="card-trigger">Card</a>
			<div brnHoverCardPopup *brnHoverCardPortal data-testid="card">
				<span brnTooltip>
					<button brnTooltipTrigger delay="0" closeDelay="0" data-testid="tooltip-trigger">Help</button>
					<span brnTooltipPopup *brnTooltipPortal data-testid="tooltip">
						<span brnPopover [modal]="false">
							<button brnPopoverTrigger openOnHover [delay]="0" [closeDelay]="400" data-testid="popover-trigger">
								More
							</button>
							<span brnPopoverPopup *brnPopoverPortal data-testid="popover">Popover</span>
						</span>
					</span>
				</span>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
class TooltipBetweenHost {}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function pointer(type: string, target: Element, relatedTarget: Element | null = null): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', relatedTarget }));
}

function moveOver(target: Element): void {
	target.dispatchEvent(
		new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true, clientX: 3000, clientY: 3000 }),
	);
}

const shown = () => [find('card') !== null, find('tooltip') !== null, find('popover') !== null];

describe('BrnTooltip between a hover card and a popover', () => {
	it('waits for the popover inside it, and all three close when the pointer rests on the page', async () => {
		const fixture = TestBed.createComponent(TooltipBetweenHost);
		await settle(fixture);
		const enter = async (from: string, to: string) => {
			pointer('pointerleave', get(from), get(to));
			pointer('pointerenter', get(to));
			moveOver(get(to));
			await settle(fixture, 20);
		};
		pointer('pointerenter', get('card-trigger'));
		await settle(fixture, 20);
		await enter('card-trigger', 'card');
		pointer('pointerenter', get('tooltip-trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('tooltip-trigger'), get('tooltip'));
		await enter('card', 'tooltip');
		pointer('pointerenter', get('popover-trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('popover-trigger'), get('popover'));
		await enter('tooltip', 'popover');
		expect(shown()).toEqual([true, true, true]);

		pointer('pointerleave', get('popover'), get('outside'));
		moveOver(get('outside'));
		await settle(fixture, 50);
		expect(shown()).toEqual([true, true, true]);
		await settle(fixture, 500);
		expect(shown()).toEqual([false, false, false]);
		fixture.destroy();
	});
});
