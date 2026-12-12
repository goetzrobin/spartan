import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div id="tooltip-host-one" data-testid="one"></div>
		<div id="tooltip-host-two" data-testid="two"></div>
		<span brnTooltip>
			<button brnTooltipTrigger delay="0" data-testid="trigger">Save</button>
			<span brnTooltipContent *brnTooltipPortal="let tip; container: container()" data-testid="content">
				Save the file
			</span>
		</span>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly container = signal<string | null>('#tooltip-host-one');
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

async function hover(fixture: ComponentFixture<unknown>): Promise<void> {
	get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
	await settle(fixture, 20);
}

async function unhover(fixture: ComponentFixture<unknown>): Promise<void> {
	get('trigger').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: get('after') }));
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
	await settle(fixture, 50);
}

describe('BrnTooltip portal container', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('renders the tooltip into the container it is given [ngtt-49]', async () => {
		await hover(fixture);
		expect(get('content').parentElement?.parentElement).toBe(get('one'));
	});

	it('renders into the new container when it changes between opens [ngtt-50]', async () => {
		await hover(fixture);
		expect(get('content').parentElement?.parentElement).toBe(get('one'));
		await unhover(fixture);
		expect(find('content')).toBeNull();
		fixture.componentInstance.container.set('#tooltip-host-two');
		await settle(fixture);
		await hover(fixture);
		expect(get('content').parentElement?.parentElement).toBe(get('two'));
		await unhover(fixture);
		fixture.componentInstance.container.set(null);
		await settle(fixture);
		await hover(fixture);
		expect(get('content').parentElement?.parentElement).toBe(document.body);
	});
});
