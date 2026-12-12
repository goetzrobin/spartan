import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BrnVirtualAnchor, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports } from '../index';

const START_X = 150;
const MOVED_X = 260;
const POINT_Y = 250;
const FRAMES = 4;

class MovingPoint implements BrnVirtualAnchor {
	public x = START_X;

	public getBoundingClientRect(): DOMRect {
		return new DOMRect(this.x, POINT_Y, 0, 0);
	}
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnTooltip defaultOpen side="top" [anchor]="point" [trackPosition]="trackPosition()">
			<button brnTooltipTrigger data-testid="trigger">T</button>
			<span brnTooltipContent *brnTooltipPortal data-testid="content" style="display: block; width: 60px">Tip</span>
		</span>
	`,
})
class Host {
	public readonly trackPosition = input<boolean | undefined>(undefined);
	public readonly point = new MovingPoint();
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await frame();
	}
}

async function frames(count: number): Promise<void> {
	for (let index = 0; index < count; index++) await frame();
}

function centre(): number {
	const box = get('content').getBoundingClientRect();
	return Math.round(box.left + box.width / 2);
}

async function moved(fixture: ComponentFixture<Host>): Promise<number> {
	await settle(fixture);
	expect(centre()).toBe(START_X);
	fixture.componentInstance.point.x = MOVED_X;
	await frames(FRAMES);
	return centre();
}

describe('BrnTooltip trackPosition', () => {
	let fixture: ComponentFixture<Host> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	it('follows an anchor that moves without any layout change on every frame [ngtt-66, ngtt-68]', async () => {
		const host = TestBed.createComponent(Host);
		fixture = host;
		host.componentRef.setInput('trackPosition', true);
		expect(await moved(host)).toBe(MOVED_X);
	});

	it('stays where it was placed when such an anchor moves and trackPosition is off', async () => {
		const host = TestBed.createComponent(Host);
		fixture = host;
		expect(await moved(host)).toBe(START_X);
	});
});

describe('BrnTooltip trackPosition from the popover config', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [provideBrnPopoverConfig({ trackPosition: true })] });
	});

	it('follows the moving anchor when the config turns trackPosition on [ngtt-69]', async () => {
		const host = TestBed.createComponent(Host);
		try {
			expect(await moved(host)).toBe(MOVED_X);
		} finally {
			host.destroy();
		}
	});
});
