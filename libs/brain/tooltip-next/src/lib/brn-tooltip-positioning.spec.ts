import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
	type BrnAlignCollision,
	type BrnAnchor,
	type BrnSideCollision,
	brnPointAnchor,
} from '@spartan-ng/brain/popover-next';
import { BrnTooltip, BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span
			brnTooltip
			#tip="brnTooltip"
			side="top"
			[sideCollision]="sideCollision()"
			[alignCollision]="alignCollision()"
			[anchor]="anchor()"
		>
			<button
				brnTooltipTrigger
				data-testid="trigger"
				[style.position]="'fixed'"
				[style.top.px]="top()"
				[style.left.px]="left()"
				style="width: 20px; height: 20px"
			>
				T
			</button>
			<span brnTooltipContent *brnTooltipPortal data-testid="content" style="width: 200px; height: 30px">Tip</span>
		</span>
	`,
})
class Host {
	public readonly sideCollision = signal<BrnSideCollision | undefined>(undefined);
	public readonly alignCollision = signal<BrnAlignCollision | undefined>(undefined);
	public readonly anchor = signal<BrnAnchor | null | undefined>(undefined);
	public readonly top = signal(4);
	public readonly left = signal(0);
	public readonly tooltip = viewChild.required<BrnTooltip>('tip');
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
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

describe('BrnTooltip positioning inputs', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function show(): Promise<HTMLElement> {
		host.tooltip().api.open();
		await settle(fixture, 30);
		return get('content');
	}

	it('flips to the other side near an edge by default and stays put with sideCollision none [ngtt-52]', async () => {
		const flipped = await show();
		expect(flipped.getAttribute('data-side')).toBe('bottom');
		host.tooltip().api.close();
		await settle(fixture, 30);

		host.sideCollision.set('none');
		await settle(fixture);
		const kept = await show();
		expect(kept.getAttribute('data-side')).toBe('top');
		expect(kept.getBoundingClientRect().top).toBeLessThan(0);
	});

	it('shifts back into the viewport with alignCollision shift and overflows with none [ngtt-53]', async () => {
		host.top.set(200);
		host.alignCollision.set('shift');
		await settle(fixture);
		const shifted = await show();
		expect(Math.round(shifted.getBoundingClientRect().left)).toBe(5);
		host.tooltip().api.close();
		await settle(fixture, 30);

		host.alignCollision.set('none');
		await settle(fixture);
		const overflowing = await show();
		expect(Math.round(overflowing.getBoundingClientRect().left)).toBe(10 - 100);
	});

	it('opens from code at the coordinates of a point anchor [ngtt-64, ngtt-67]', async () => {
		host.top.set(400);
		host.anchor.set(brnPointAnchor(150, 250));
		await settle(fixture);
		const content = await show();
		const box = content.getBoundingClientRect();
		expect(content.style.left).not.toBe('');
		expect(content.style.top).not.toBe('');
		expect(Math.round(box.bottom)).toBe(250);
		expect(Math.round(box.left + box.width / 2)).toBe(150);
	});

	it('places itself against the trigger when the anchor is null [ngtt-65]', async () => {
		host.top.set(400);
		host.left.set(300);
		host.anchor.set(null);
		await settle(fixture);
		const content = await show();
		const box = content.getBoundingClientRect();
		const trigger = get('trigger').getBoundingClientRect();
		expect(Math.abs(box.bottom - trigger.top)).toBeLessThan(1);
		expect(Math.abs(box.left + box.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThanOrEqual(1);
	});
});
