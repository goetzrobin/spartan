import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmTooltipImports, provideHlmTooltipConfig } from '../index';

@Directive({ selector: '[hlmTestNoWindow]', providers: [provideHlmTooltipConfig({ timeout: 0 })] })
class NoWindowConfig {}

@Component({
	imports: [HlmTooltipImports, NoWindowConfig],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmTooltipProvider [timeout]="5000" hlmTestNoWindow style="margin: 150px; display: flex; gap: 32px">
			<span hlmTooltip>
				<button hlmTooltipTrigger [delay]="300" data-testid="one">One</button>
				<span hlmTooltipContent *hlmTooltipPortal data-testid="one-content">One</span>
			</span>
			<span hlmTooltip>
				<button hlmTooltipTrigger [delay]="300" data-testid="two">Two</button>
				<span hlmTooltipContent *hlmTooltipPortal data-testid="two-content">Two</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms));
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function hover(id: string): void {
	get(id).dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
	get(id).dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
}

function unhover(id: string): void {
	get(id).dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: get('after') }));
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
}

const shown = (id: string) => document.querySelector(`[data-testid="${id}-content"]`) !== null;

describe('HlmTooltipProvider beside a helm config on the same element', () => {
	it('keeps the timeout of the config for the group the config provides', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		hover('one');
		await settle(fixture, 400);
		expect(shown('one')).toBe(true);
		unhover('one');
		await settle(fixture);

		hover('two');
		await settle(fixture, 50);
		expect(shown('two')).toBe(false);
		await settle(fixture, 350);
		expect(shown('two')).toBe(true);
		fixture.destroy();
	});
});
