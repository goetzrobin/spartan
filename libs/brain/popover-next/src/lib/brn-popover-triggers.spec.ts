import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover style="display: block; padding-left: 150px" (openChangeDetails)="onDetails($event)">
			<button brnPopoverTrigger data-testid="first">First</button>
			<button brnPopoverTrigger data-testid="second" style="margin-left: 40px">Second</button>
			<div brnPopoverContent *brnPopoverPortal class="panel" data-testid="content" style="width: 100px">Shared</div>
		</div>
	`,
})
class TwoTriggerHost {
	public readonly reasons: string[] = [];

	onDetails(details: BrnPopoverChangeDetails): void {
		this.reasons.push(`${details.open ? 'open' : 'close'}:${details.reason}`);
	}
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

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = get(id);
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

function centredUnder(id: string): boolean {
	const trigger = get(id).getBoundingClientRect();
	const popup = get('content').getBoundingClientRect();
	return Math.abs(popup.left + popup.width / 2 - (trigger.left + trigger.width / 2)) < 1;
}

// The test setup turns transitions off for every element; the exit test needs a real one.
const css = `
	.panel { transition: opacity 100ms !important; }
	.panel[data-ending-style] { opacity: 0; }
`;

describe.each(brnChangeDetectionModes)('BrnPopover with two triggers (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = css;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	async function openFromFirst(): Promise<ComponentFixture<TwoTriggerHost>> {
		const fixture = TestBed.createComponent(TwoTriggerHost);
		await settle(fixture);
		await press(fixture, 'first');
		await new Promise((resolve) => setTimeout(resolve, 150));
		await settle(fixture);
		expect(centredUnder('first')).toBe(true);
		return fixture;
	}

	it('moves the open popup to the second trigger without closing it [detached-9]', async () => {
		const fixture = await openFromFirst();
		await press(fixture, 'second');
		expect(get('second').getAttribute('aria-expanded')).toBe('true');
		expect(get('first').getAttribute('aria-expanded')).toBe('false');
		expect(centredUnder('second')).toBe(true);
		expect(fixture.componentInstance.reasons).toEqual(['open:trigger-press', 'open:trigger-press']);
	});

	it('anchors to the second trigger when it reopens the popup during the exit transition', async () => {
		const fixture = await openFromFirst();
		await press(fixture, 'first');
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		await press(fixture, 'second');
		await new Promise((resolve) => setTimeout(resolve, 150));
		await settle(fixture);
		expect(get('second').getAttribute('aria-expanded')).toBe('true');
		expect(centredUnder('second')).toBe(true);
	});
});
