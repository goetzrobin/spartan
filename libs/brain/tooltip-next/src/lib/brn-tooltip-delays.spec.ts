import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnTooltipImports } from '../index';

const FIRST_CLOSE_DELAY = 100;
const LATER_CLOSE_DELAY = 400;

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<span brnTooltip [disableHoverablePopup]="true">
				<button brnTooltipTrigger delay="0" [closeDelay]="closeDelay()" data-testid="trigger">Save</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="content">Save the file</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly closeDelay = signal(FIRST_CLOSE_DELAY);
}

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

describe('BrnTooltip closeDelay', () => {
	it('waits for the latest closeDelay after it changes while the tooltip is open [tt-96]', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture, 20);
		expect(find('content')).not.toBeNull();
		fixture.componentInstance.closeDelay.set(LATER_CLOSE_DELAY);
		await settle(fixture);
		get('trigger').dispatchEvent(
			new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: get('after') }),
		);
		await settle(fixture, FIRST_CLOSE_DELAY * 2);
		expect(find('content')).not.toBeNull();
		await settle(fixture, LATER_CLOSE_DELAY);
		expect(find('content')).toBeNull();
		fixture.destroy();
	});
});
