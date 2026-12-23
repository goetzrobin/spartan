import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnHoverCardImports } from '@spartan-ng/brain/hover-card-next';
import { BrnTooltipImports } from '../index';

@Component({
	imports: [BrnHoverCardImports, BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard style="display: block; margin: 150px">
			<a brnHoverCardTrigger href="#card" [delay]="0" [closeDelay]="200" data-testid="card-trigger">Card</a>
			<div brnHoverCardPopup *brnHoverCardPortal data-testid="card">
				<span brnTooltip>
					<button brnTooltipTrigger delay="0" closeDelay="0" data-testid="tooltip-trigger">Help</button>
					<span brnTooltipPopup *brnTooltipPortal data-testid="tooltip">Tooltip</span>
				</span>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
class TooltipInCardHost {}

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

const shown = () => [find('card') !== null, find('tooltip') !== null];

describe('BrnTooltip inside a hover card', () => {
	let fixture: ComponentFixture<TooltipInCardHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(TooltipInCardHost);
		await settle(fixture);
		pointer('pointerenter', get('card-trigger'));
		await settle(fixture, 20);
		pointer('pointerleave', get('card-trigger'), get('card'));
		pointer('pointerenter', get('card'));
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('leaves the card its own close delay, so a pointer that slips off and comes back keeps the card', async () => {
		pointer('pointerenter', get('tooltip-trigger'));
		await settle(fixture, 20);
		expect(shown()).toEqual([true, true]);
		pointer('pointerleave', get('tooltip-trigger'), get('outside'));
		pointer('pointerleave', get('card'), get('outside'));
		moveOver(get('outside'));
		await wait(60);
		expect(shown()).toEqual([true, false]);
		pointer('pointerenter', get('card'));
		await settle(fixture, 260);
		expect(shown()).toEqual([true, false]);
	});

	it('does not hold the card open while focus shows the tooltip and the pointer has left', async () => {
		get('tooltip-trigger').focus();
		await settle(fixture, 20);
		expect(shown()).toEqual([true, true]);
		pointer('pointerleave', get('card'), get('outside'));
		moveOver(get('outside'));
		await settle(fixture, 300);
		expect(shown()).toEqual([false, false]);
	});
});
