import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFallbackAxisSide } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports } from '../index';

const POPUP_WIDTH = 200;
const POPUP_HEIGHT = 40;
const ARROW_SIZE = 10;
const NARROW_TRIGGER = 20;
const WIDE_TRIGGER = 200;
const FAR_ARROW_PADDING = 40;
const TALL_POPUP_WIDTH = 100;

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="position: fixed; top: 0; left: 0">
			<span brnTooltip defaultOpen side="bottom" [arrowPadding]="arrowPadding()">
				<button brnTooltipTrigger [style.width.px]="triggerWidth()" style="height: 20px; padding: 0; border: 0">
					T
				</button>
				<span
					brnTooltipContent
					*brnTooltipPortal
					data-testid="content"
					[style.width.px]="popupWidth"
					[style.height.px]="popupHeight"
					style="display: block"
				>
					<span brnTooltipArrow data-testid="arrow" [style.width.px]="arrowSize" [style.height.px]="arrowSize"></span>
				</span>
			</span>
		</div>
	`,
})
class ArrowHost {
	public readonly arrowPadding = input<number | undefined>(undefined);
	public readonly triggerWidth = input(NARROW_TRIGGER);
	public readonly popupWidth = POPUP_WIDTH;
	public readonly popupHeight = POPUP_HEIGHT;
	public readonly arrowSize = ARROW_SIZE;
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="position: fixed; top: 50%; left: 16px">
			<span brnTooltip defaultOpen side="bottom" [fallbackAxisSide]="fallbackAxisSide()">
				<button brnTooltipTrigger>trigger</button>
				<span
					brnTooltipContent
					*brnTooltipPortal
					data-testid="content"
					[style.width.px]="popupWidth"
					style="display: block; height: 75vh"
				>
					Tall
				</span>
			</span>
		</div>
	`,
})
class TallHost {
	public readonly fallbackAxisSide = input<BrnFallbackAxisSide | undefined>(undefined);
	public readonly popupWidth = TALL_POPUP_WIDTH;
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
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

describe('BrnTooltip collision avoidance', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	it('keeps the arrow off the corners by arrowPadding and marks it uncentered [tt-110, ngtt-80]', async () => {
		const host = TestBed.createComponent(ArrowHost);
		fixture = host;
		host.componentRef.setInput('arrowPadding', FAR_ARROW_PADDING);
		await settle(host);

		const arrow = get('arrow');
		expect(arrow.hasAttribute('data-uncentered')).toBe(true);
		expect(arrow.style.left).toBe(`${FAR_ARROW_PADDING}px`);
	});

	it('points the arrow at the trigger centre near the corner when arrowPadding is 0', async () => {
		const host = TestBed.createComponent(ArrowHost);
		fixture = host;
		host.componentRef.setInput('arrowPadding', 0);
		await settle(host);

		const arrow = get('arrow').getBoundingClientRect();
		expect(get('arrow').hasAttribute('data-uncentered')).toBe(false);
		expect(Math.round(arrow.left + arrow.width / 2)).toBe(NARROW_TRIGGER / 2);
	});

	it('is not marked uncentered when the trigger is wide enough to point at', async () => {
		const host = TestBed.createComponent(ArrowHost);
		fixture = host;
		host.componentRef.setInput('arrowPadding', 0);
		host.componentRef.setInput('triggerWidth', WIDE_TRIGGER);
		await settle(host);

		expect(get('arrow').hasAttribute('data-uncentered')).toBe(false);
	});

	it('moves beside the trigger when it fits neither above nor below it [tt-175]', async () => {
		fixture = TestBed.createComponent(TallHost);
		await settle(fixture);

		expect(get('content').getAttribute('data-side')).toBe('right');
	});

	it('stays above or below the trigger with fallbackAxisSide none [tt-176]', async () => {
		const host = TestBed.createComponent(TallHost);
		fixture = host;
		host.componentRef.setInput('fallbackAxisSide', 'none');
		await settle(host);

		expect(get('content').getAttribute('data-side')).toMatch(/^(top|bottom)$/);
	});
});
