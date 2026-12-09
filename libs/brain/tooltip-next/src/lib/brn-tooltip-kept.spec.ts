import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<span brnTooltip [keepMounted]="keepMounted()">
				<button brnTooltipTrigger delay="0" closeDelay="0" data-testid="trigger">Toggle</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="content">Content</span>
			</span>
		</div>
	`,
})
class Host {
	public readonly keepMounted = input(true);
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await new Promise<void>((resolve) => setTimeout(resolve, ms));
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

describe('BrnTooltip keepMounted before the first open', () => {
	let fixture: ComponentFixture<Host>;

	afterEach(() => {
		fixture.destroy();
	});

	it('renders the closed tooltip hidden instead of leaving it out [tt-112]', async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
		const content = find('content');
		expect(content).not.toBeNull();
		expect(content?.parentElement?.hidden).toBe(true);
		expect(content?.hasAttribute('data-closed')).toBe(true);
		expect(content?.checkVisibility()).toBe(false);

		find('trigger')?.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture, 20);
		expect(find('content')).toBe(content);
		expect(content?.parentElement?.hidden).toBe(false);
		expect(content?.hasAttribute('data-open')).toBe(true);
	});

	it('leaves the closed tooltip out of the page without keepMounted', async () => {
		fixture = TestBed.createComponent(Host);
		fixture.componentRef.setInput('keepMounted', false);
		await settle(fixture);
		expect(find('content')).toBeNull();
	});
});
