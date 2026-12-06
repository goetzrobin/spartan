import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnTooltip, BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div style="margin: 150px">
			<span brnTooltip #tip="brnTooltip" [disabled]="disabled()" (openChange)="changes.push($event)">
				<button brnTooltipTrigger delay="0" [disabled]="triggerDisabled()" data-testid="trigger">Save</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="content">Save the file</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly disabled = signal(false);
	public readonly triggerDisabled = signal<boolean | undefined>(true);
	public readonly changes: boolean[] = [];
	public readonly tooltip = viewChild.required<BrnTooltip>('tip');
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

function leave(id: string): void {
	pointer('pointerleave', get(id), get('after'));
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
}

const isOpen = () => find('content')?.hasAttribute('data-open') === true;

describe('BrnTooltip with a disabled trigger', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(async () => {
		fixture.destroy();
		await parkPointer();
	});

	it('does not open on hover or keyboard focus [tt-21]', async () => {
		pointer('pointerenter', get('trigger'));
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 30);
		expect(document.activeElement).toBe(get('trigger'));
		expect(get('trigger').hasAttribute('data-trigger-disabled')).toBe(true);
		expect(find('content')).toBeNull();
	});

	it('still opens and closes through the api of the tooltip [ngtt-18, ngtt-19]', async () => {
		host.tooltip().api.open();
		await settle(fixture, 20);
		expect(isOpen()).toBe(true);
		host.tooltip().api.close();
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
	});

	it('stays open when the pointer leaves or the trigger loses focus after code opened it [ngtt-20, ngtt-21]', async () => {
		get('trigger').focus();
		host.tooltip().api.open();
		await settle(fixture, 20);
		pointer('pointerenter', get('trigger'));
		leave('trigger');
		await settle(fixture, 30);
		expect(isOpen()).toBe(true);
		get('after').focus();
		await settle(fixture, 30);
		expect(isOpen()).toBe(true);
	});

	it('opens when it is enabled while the pointer rests on it, and closes when the pointer leaves [ngtt-22, ngtt-26]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
		host.triggerDisabled.set(false);
		await settle(fixture, 30);
		expect(isOpen()).toBe(true);

		leave('trigger');
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
	});

	it('stays closed when it is enabled while it has focus from a click and the pointer has left [ngtt-24]', async () => {
		await userEvent.click(get('trigger'));
		await userEvent.hover(get('after'));
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('trigger'));
		host.triggerDisabled.set(false);
		await settle(fixture, 50);
		expect(find('content')).toBeNull();
	});

	it('stays closed when it is enabled with no pointer and no focus on it [ngtt-25]', async () => {
		host.triggerDisabled.set(false);
		await settle(fixture, 50);
		expect(find('content')).toBeNull();
		expect(host.changes).toEqual([]);
	});

	it('stays disabled inside a disabled tooltip even when the trigger sets disabled to false [tt-27]', async () => {
		host.disabled.set(true);
		host.triggerDisabled.set(false);
		await settle(fixture);
		expect(get('trigger').hasAttribute('data-trigger-disabled')).toBe(true);
		pointer('pointerenter', get('trigger'));
		get('trigger').focus();
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
		expect(host.changes).toEqual([]);
	});
});
