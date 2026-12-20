import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnTooltipProvider
			[delay]="delay()"
			[closeDelay]="closeDelay()"
			[timeout]="timeout()"
			style="margin: 150px; display: flex; gap: 32px"
		>
			@for (name of names(); track name) {
				<span brnTooltip>
					@if (name !== hiddenTrigger()) {
						<button brnTooltipTrigger [delay]="triggerDelay()" [attr.data-testid]="name">{{ name }}</button>
					}
					<span brnTooltipPopup *brnTooltipPortal [attr.data-testid]="'popup-' + name">Content {{ name }}</span>
				</span>
			}
		</div>
		<button data-testid="after">After</button>
	`,
})
export class ProvidedTooltips {
	public readonly delay = signal<number | undefined>(100);
	public readonly closeDelay = signal<number | undefined>(undefined);
	public readonly timeout = signal<number | undefined>(400);
	public readonly triggerDelay = signal<number | undefined>(undefined);
	public readonly names = signal(['One', 'Two']);
	public readonly hiddenTrigger = signal<string | null>(null);
}

export function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

export function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

export function hover(id: string): void {
	get(id).dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
	get(id).dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
}

export function unhover(id: string): void {
	get(id).dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: get('after') }));
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
}

export const shown = (name: string) => find(`popup-${name}`) !== null;
