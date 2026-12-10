import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnTooltipImports, provideBrnTooltipConfig } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div style="margin: 150px">
			<span brnTooltip [disabled]="disabled()" (openChangeDetails)="changes.push($event.reason)">
				<button brnTooltipTrigger [delay]="delay()" [closeOnClick]="closeOnClick()" data-testid="trigger">Save</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="content">Save the file</span>
			</span>
			<span brnTooltip>
				<button brnTooltipTrigger [delay]="delay()" data-testid="second">Open</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="second-content">Open a file</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly delay = signal(20);
	public readonly disabled = signal(false);
	public readonly closeOnClick = signal(true);
	public readonly changes: string[] = [];
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function parkPointer(): Promise<void> {
	const corner = document.body.appendChild(document.createElement('div'));
	corner.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 4px; height: 4px;';
	await userEvent.hover(corner);
	corner.remove();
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

async function hover(fixture: ComponentFixture<unknown>, id: string, ms = 40): Promise<void> {
	pointer('pointerenter', get(id));
	await settle(fixture, ms);
}

async function leave(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	pointer('pointerleave', get(id), get('after'));
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
	await settle(fixture, 20);
}

describe('BrnTooltip', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(async () => {
		fixture.destroy();
		await parkPointer();
	});

	it('opens above the trigger after the delay and describes it [tt-4, tt-12, tt-113, tt-132, tt-174, ngtt-1, ngtt-2, ngtt-4, ngtt-9, ngtt-13, ngtt-73, ngtt-75]', async () => {
		fixture.componentInstance.delay.set(300);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 100);
		expect(find('content')).toBeNull();
		expect(get('trigger').hasAttribute('aria-describedby')).toBe(false);

		await settle(fixture, 300);
		const content = get('content');
		expect(content.getAttribute('role')).toBe('tooltip');
		expect(content.getAttribute('data-side')).toBe('top');
		expect(get('trigger').getAttribute('aria-describedby')).toBe(content.id);
		expect(fixture.componentInstance.changes).toEqual(['trigger-hover']);
	});

	it('closes when the pointer leaves [tt-6, tt-141, ngtt-6, ngtt-15, ngtt-76, old-tip-9]', async () => {
		await hover(fixture, 'trigger');
		await leave(fixture, 'trigger');
		expect(find('content')).toBeNull();
		expect(get('trigger').hasAttribute('aria-describedby')).toBe(false);
	});

	it('stays open while the pointer is on the tooltip [ngtt-27]', async () => {
		await hover(fixture, 'trigger');
		pointer('pointerleave', get('trigger'), get('content'));
		pointer('pointerenter', get('content'));
		await settle(fixture, 40);
		expect(get('content').hasAttribute('data-open')).toBe(true);
	});

	it('opens at once on keyboard focus and closes on blur, without moving focus [tt-7, tt-8, ngtt-5, ngtt-7, ngtt-74, ngtt-83]', async () => {
		fixture.componentInstance.delay.set(5000);
		await settle(fixture);
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(document.activeElement).toBe(get('trigger'));

		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
	});

	it('does not open when the trigger is focused by a click', async () => {
		fixture.componentInstance.delay.set(5000);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
	});

	it('closes when the trigger is pressed', async () => {
		await hover(fixture, 'trigger');
		get('trigger').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }));
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
	});

	it('cancels a pending open when the trigger is pressed first [tt-35]', async () => {
		fixture.componentInstance.delay.set(100);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		get('trigger').click();
		await settle(fixture, 200);
		expect(find('content')).toBeNull();
	});

	it('stays open on a press when closeOnClick is off [tt-39]', async () => {
		fixture.componentInstance.closeOnClick.set(false);
		await hover(fixture, 'trigger');
		get('trigger').click();
		await settle(fixture, 40);
		expect(get('content').hasAttribute('data-open')).toBe(true);
	});

	it('closes on Escape [tt-34, tt-123, tt-141, ngtt-12, ngtt-77]', async () => {
		await hover(fixture, 'trigger');
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('content')).toBeNull();
		expect(fixture.componentInstance.changes).toEqual(['trigger-hover', 'escape-key']);
	});

	it('does not open while disabled, and closes when it becomes disabled [tt-20, tt-22, tt-26, ngtt-16, ngtt-78]', async () => {
		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		await hover(fixture, 'trigger');
		expect(find('content')).toBeNull();
		expect(get('trigger').hasAttribute('data-trigger-disabled')).toBe(true);

		fixture.componentInstance.disabled.set(false);
		await settle(fixture);
		await hover(fixture, 'trigger');
		expect(get('content').hasAttribute('data-open')).toBe(true);
		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		expect(find('content')).toBeNull();
	});

	it('makes the second tooltip wait its full delay when no group is configured', async () => {
		await hover(fixture, 'trigger');
		await leave(fixture, 'trigger');
		fixture.componentInstance.delay.set(300);
		await settle(fixture);
		pointer('pointerenter', get('second'));
		await settle(fixture, 100);
		expect(find('second-content')).toBeNull();
	});
});

describe('BrnTooltip in a group', () => {
	it('opens the next tooltip at once after one has just closed, and waits again later [tt-97, tt-99, old-tip-15]', async () => {
		TestBed.configureTestingModule({ providers: [provideBrnTooltipConfig({ timeout: 300 })] });
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		await hover(fixture, 'trigger');
		await leave(fixture, 'trigger');
		fixture.componentInstance.delay.set(2000);
		await settle(fixture);

		await hover(fixture, 'second', 20);
		expect(get('second-content').hasAttribute('data-open')).toBe(true);

		await leave(fixture, 'second');
		await settle(fixture, 400);
		await hover(fixture, 'trigger', 100);
		expect(find('content')).toBeNull();
		fixture.destroy();
	});
});
