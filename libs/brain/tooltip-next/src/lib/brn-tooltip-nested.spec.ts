import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnTooltip, BrnTooltipImports, provideBrnTooltipConfig } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div style="margin: 150px">
			<span
				brnTooltip
				#outer="brnTooltip"
				[open]="outerOpen()"
				[disabled]="outerDisabled()"
				(openChange)="outerChanges.push($event)"
			>
				<div
					brnTooltipTrigger
					[delay]="outerDelay()"
					tabindex="0"
					data-testid="outer"
					style="display: inline-block; padding: 40px; border: 1px solid"
				>
					<span data-testid="area">Outer area</span>
					<span brnTooltip #inner="brnTooltip">
						<button brnTooltipTrigger delay="0" [disabled]="innerDisabled()" data-testid="inner">Inner</button>
						<span brnTooltipContent *brnTooltipPortal data-testid="inner-content">Inner tooltip</span>
					</span>
					<span brnTooltip>
						<button brnTooltipTrigger delay="0" data-testid="sibling">Sibling</button>
						<span brnTooltipContent *brnTooltipPortal data-testid="sibling-content">Sibling tooltip</span>
					</span>
					<button data-testid="plain">Plain</button>
				</div>
				<span brnTooltipContent *brnTooltipPortal data-testid="outer-content">Outer tooltip</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly outerOpen = signal<boolean | undefined>(undefined);
	public readonly outerDisabled = signal(false);
	public readonly outerDelay = signal(0);
	public readonly innerDisabled = signal(false);
	public readonly outerChanges: boolean[] = [];
	public readonly outer = viewChild.required<BrnTooltip>('outer');
	public readonly inner = viewChild.required<BrnTooltip>('inner');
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

function ancestors(element: Element): Element[] {
	const chain: Element[] = [];
	for (let node: Element | null = element; node !== null; node = node.parentElement) chain.push(node);
	return chain;
}

function move(from: Element | null, to: Element): void {
	const left = from === null ? [] : ancestors(from).filter((node) => !node.contains(to));
	const entered = ancestors(to).filter((node) => from === null || !node.contains(from));
	if (from !== null) {
		from.dispatchEvent(new PointerEvent('pointerout', { pointerType: 'mouse', relatedTarget: to, bubbles: true }));
		for (const node of left) {
			node.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: to }));
		}
	}
	to.dispatchEvent(new PointerEvent('pointerover', { pointerType: 'mouse', relatedTarget: from, bubbles: true }));
	for (const node of entered.reverse()) {
		node.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse', relatedTarget: from }));
	}
	to.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', bubbles: true }));
}

const isOpen = (id: string) => find(id)?.hasAttribute('data-open') === true;

describe('BrnTooltip with a trigger inside another trigger', () => {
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

	it('opens only the inner tooltip when the pointer goes straight to the inner trigger [tt-53, tt-64]', async () => {
		host.outerDelay.set(60);
		await settle(fixture);
		move(get('after'), get('inner'));
		await settle(fixture, 120);
		expect(isOpen('inner-content')).toBe(true);
		expect(find('outer-content')).toBeNull();
		expect(host.outerChanges).toEqual([]);
	});

	it('opens only the outer tooltip when the pointer is on the outer area [tt-74]', async () => {
		move(get('after'), get('area'));
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
		expect(find('inner-content')).toBeNull();
	});

	it('keeps the outer tooltip closed while the pointer moves between two inner triggers [tt-54]', async () => {
		move(get('after'), get('inner'));
		await settle(fixture, 20);
		move(get('inner'), get('sibling'));
		await settle(fixture, 20);
		expect(isOpen('sibling-content')).toBe(true);
		expect(find('outer-content')).toBeNull();
		expect(host.outerChanges).toEqual([]);
	});

	it('closes the outer tooltip when the pointer moves from its area onto the inner trigger [tt-66]', async () => {
		move(get('after'), get('area'));
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
		move(get('area'), get('inner'));
		await settle(fixture, 20);
		expect(find('outer-content')).toBeNull();
		expect(isOpen('inner-content')).toBe(true);
	});

	it('opens the outer tooltip at once when the pointer moves back to its area with no delay [tt-56]', async () => {
		move(get('after'), get('inner'));
		await settle(fixture, 20);
		move(get('inner'), get('area'));
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
		expect(find('inner-content')).toBeNull();
		expect(host.outerChanges).toEqual([true]);
	});

	it('waits for the full delay of the outer tooltip after the pointer moves back to its area [tt-58, tt-65]', async () => {
		host.outerDelay.set(150);
		await settle(fixture);
		move(get('after'), get('inner'));
		await settle(fixture, 200);
		move(get('inner'), get('area'));
		await settle(fixture, 60);
		expect(find('outer-content')).toBeNull();
		await settle(fixture, 150);
		expect(isOpen('outer-content')).toBe(true);
	});

	it('does not open the outer tooltip when the pointer goes back to the inner trigger before the delay ends [tt-61]', async () => {
		host.outerDelay.set(100);
		await settle(fixture);
		move(get('after'), get('inner'));
		await settle(fixture, 20);
		move(get('inner'), get('area'));
		await settle(fixture, 30);
		move(get('area'), get('inner'));
		await settle(fixture, 200);
		expect(find('outer-content')).toBeNull();
		expect(host.outerChanges).toEqual([]);
	});

	it('does not open the outer tooltip when the pointer leaves the outer trigger before the delay ends [tt-63]', async () => {
		host.outerDelay.set(100);
		await settle(fixture);
		move(get('after'), get('inner'));
		await settle(fixture, 20);
		move(get('inner'), get('area'));
		await settle(fixture, 30);
		move(get('area'), get('after'));
		await settle(fixture, 200);
		expect(find('outer-content')).toBeNull();
		expect(host.outerChanges).toEqual([]);
	});

	it('keeps a disabled outer tooltip closed while the pointer moves between the inner trigger and its area [tt-57]', async () => {
		host.outerDisabled.set(true);
		await settle(fixture);
		move(get('after'), get('inner'));
		await settle(fixture, 20);
		move(get('inner'), get('area'));
		await settle(fixture, 20);
		expect(find('outer-content')).toBeNull();
		expect(host.outerChanges).toEqual([]);
	});

	it('keeps an outer tooltip that focus opened while the pointer is on the inner trigger [tt-67]', async () => {
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
		move(get('after'), get('inner'));
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
		expect(isOpen('inner-content')).toBe(true);
	});

	it('keeps an outer tooltip that its open input holds open while the pointer is on the inner trigger [tt-68]', async () => {
		host.outerOpen.set(true);
		await settle(fixture, 20);
		move(get('after'), get('inner'));
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
		expect(isOpen('inner-content')).toBe(true);
		expect(host.outerChanges).toEqual([]);
	});

	it('opens only the inner tooltip when keyboard focus lands on the inner trigger, and closes it when focus moves on [tt-69, tt-70]', async () => {
		get('outer').focus();
		await settle(fixture, 20);
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('inner'));
		expect(isOpen('inner-content')).toBe(true);
		expect(find('outer-content')).toBeNull();

		await userEvent.keyboard('{Tab}');
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('plain'));
		expect(find('inner-content')).toBeNull();
		expect(find('sibling-content')).toBeNull();
	});

	it('does not report an open outer tooltip again when the pointer comes back to its area [tt-59]', async () => {
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(host.outerChanges).toEqual([true]);
		move(get('after'), get('inner'));
		await settle(fixture, 20);
		move(get('inner'), get('area'));
		await settle(fixture, 50);
		expect(isOpen('outer-content')).toBe(true);
		expect(host.outerChanges).toEqual([true]);
	});

	it('keeps the outer tooltip closed while the pointer is on the tooltip of the inner trigger [tt-62]', async () => {
		move(get('after'), get('inner'));
		await settle(fixture, 20);
		move(get('inner'), get('inner-content'));
		await settle(fixture, 50);
		expect(isOpen('inner-content')).toBe(true);
		expect(find('outer-content')).toBeNull();
		expect(host.outerChanges).toEqual([]);
	});

	it('closes the outer tooltip for good when the pointer goes from its tooltip to the inner trigger [tt-77]', async () => {
		move(get('after'), get('area'));
		await settle(fixture, 20);
		move(get('area'), get('outer-content'));
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
		move(get('outer-content'), get('inner'));
		await settle(fixture, 50);
		expect(find('outer-content')).toBeNull();
		expect(isOpen('inner-content')).toBe(true);
		expect(host.outerChanges).toEqual([true, false]);
	});

	it('ignores a touch pointer on the inner trigger and the outer area, and follows the mouse afterwards [tt-75, tt-76]', async () => {
		for (const id of ['inner', 'area', 'inner', 'area']) {
			get(id).dispatchEvent(new PointerEvent('pointerover', { pointerType: 'touch', bubbles: true }));
			get('outer').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }));
		}
		await settle(fixture, 50);
		expect(find('outer-content')).toBeNull();
		expect(find('inner-content')).toBeNull();

		move(get('after'), get('area'));
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
	});

	it('opens the outer tooltip when the pointer is on a disabled inner trigger [tt-71]', async () => {
		host.innerDisabled.set(true);
		await settle(fixture);
		move(get('after'), get('inner'));
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
		expect(find('inner-content')).toBeNull();
	});

	it('shows both tooltips when code opens the outer and then the inner one [ngtt-54, ngtt-55]', async () => {
		host.outer().api.open();
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
		host.inner().api.open();
		await settle(fixture, 20);
		expect(isOpen('outer-content')).toBe(true);
		expect(isOpen('inner-content')).toBe(true);
	});
});

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			<span brnTooltip (openChange)="changes.push('one ' + $event)">
				<div brnTooltipTrigger data-testid="one" style="display: inline-block; padding: 30px; border: 1px solid">
					<span brnTooltip (openChange)="changes.push('two ' + $event)">
						<div brnTooltipTrigger data-testid="two" style="display: inline-block; padding: 30px; border: 1px solid">
							<span brnTooltip>
								<button brnTooltipTrigger data-testid="three">Three</button>
								<span brnTooltipContent *brnTooltipPortal data-testid="three-content">Third</span>
							</span>
						</div>
						<span brnTooltipContent *brnTooltipPortal data-testid="two-content">Second</span>
					</span>
				</div>
				<span brnTooltipContent *brnTooltipPortal data-testid="one-content">First</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class DeepHost {
	public readonly changes: string[] = [];
}

describe('BrnTooltip with triggers three levels deep and a configured delay of 0', () => {
	it('opens only the tooltip of the innermost trigger [tt-55, tt-79]', async () => {
		TestBed.configureTestingModule({ providers: [provideBrnTooltipConfig({ delay: 0 })] });
		const fixture = TestBed.createComponent(DeepHost);
		await settle(fixture);
		move(get('after'), get('three'));
		await settle(fixture, 50);
		expect(isOpen('three-content')).toBe(true);
		expect(find('two-content')).toBeNull();
		expect(find('one-content')).toBeNull();
		expect(fixture.componentInstance.changes).toEqual([]);
		fixture.destroy();
	});
});
