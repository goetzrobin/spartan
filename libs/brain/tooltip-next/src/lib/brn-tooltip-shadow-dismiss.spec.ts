import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTooltip [defaultOpen]="true" (openChangeDetails)="changes.push($event)">
			<button brnTooltipTrigger data-testid="trigger">Trigger</button>
			<div brnTooltipPopup *brnTooltipPortal="let ctx; container: shadow()" data-testid="popup">Popup</div>
		</div>
		<div data-testid="outside" style="overflow-y: auto">Outside</div>
	`,
})
class ShadowTooltipHost {
	public readonly shadow = input.required<ShadowRoot>();
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function fire(target: Element, type: string, init: PointerEventInit = {}): void {
	const options = { bubbles: true, cancelable: true, composed: true, ...init };
	target.dispatchEvent(type.startsWith('pointer') ? new PointerEvent(type, options) : new MouseEvent(type, options));
}

function clickMouse(target: Element): void {
	fire(target, 'pointerdown', { pointerType: 'mouse', button: 0 });
	fire(target, 'mousedown', { button: 0 });
	fire(target, 'pointerup', { pointerType: 'mouse' });
	fire(target, 'mouseup');
	fire(target, 'click', { detail: 1 });
}

describe('BrnTooltip in a shadow root', () => {
	let host: HTMLElement;
	let shadow: ShadowRoot;
	let fixture: ComponentFixture<ShadowTooltipHost>;

	beforeEach(async () => {
		host = document.body.appendChild(document.createElement('div'));
		shadow = host.attachShadow({ mode: 'open' });
		const mount = shadow.appendChild(document.createElement('div'));
		fixture = TestBed.createComponent(ShadowTooltipHost);
		mount.appendChild(fixture.nativeElement);
		fixture.componentRef.setInput('shadow', shadow);
		for (let attempt = 0; attempt < 10 && shadow.querySelector('[data-testid="popup"]') === null; attempt++) {
			await settle(fixture);
		}
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
		host.remove();
	});

	it.each([
		{
			name: 'another element in the same shadow root',
			target: (root: ShadowRoot) => root.querySelector('[data-testid="outside"]'),
		},
		{ name: 'the page outside the shadow root', target: () => document.body },
	])('closes on a press on $name when rendered in a shadow root [tt-223]', async ({ target }) => {
		const popup = shadow.querySelector('[data-testid="popup"]');
		expect(popup).not.toBeNull();
		expect(shadow.contains(popup)).toBe(true);
		const pressed = target(shadow);
		if (pressed === null) throw new Error('no outside target');

		clickMouse(pressed);

		const { changes } = fixture.componentInstance;
		expect(changes.map(({ open, reason }) => [open, reason])).toEqual([[false, 'outside-press']]);
		expect(changes[0]?.triggerId).toBe(shadow.querySelector('[data-testid="trigger"]')?.id);
	});
});
