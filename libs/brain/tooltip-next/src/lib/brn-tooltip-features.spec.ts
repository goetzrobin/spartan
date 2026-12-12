import { ChangeDetectionStrategy, Component, Directive, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BrnScrollBehavior, provideBrnPopoverConfig } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnTooltip, BrnTooltipImports } from '../index';

@Directive({
	selector: '[brnTestClosesOnScroll]',
	providers: [provideBrnPopoverConfig({ scrollBehavior: 'close' })],
	hostDirectives: [BrnTooltip],
})
class ClosesOnScroll {}

@Component({
	imports: [BrnTooltipImports, ClosesOnScroll],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div data-testid="scroller" style="height: 300px; overflow: auto">
			<div style="margin: 150px; height: 600px">
				<span
					brnTooltip
					#tip="brnTooltip"
					[disableHoverablePopup]="inert()"
					[scrollBehavior]="scrollBehavior()"
					[sideOffset]="sideOffset()"
					[align]="align()"
					[alignOffset]="alignOffset()"
					(openChange)="changes.push($event)"
					(openChangeComplete)="completed.push($event)"
				>
					<button
						brnTooltipTrigger
						[delay]="delay()"
						[closeOnClick]="closeOnClick()"
						[attr.aria-disabled]="ariaDisabled() ? 'true' : null"
						data-testid="trigger"
					>
						Save
					</button>
					<div brnTooltipContent *brnTooltipPortal class="tip" data-testid="content">
						Save the file
						<span brnTooltipArrow data-testid="arrow" style="width: 8px; height: 8px"></span>
					</div>
				</span>
				<span brnTestClosesOnScroll>
					<button brnTooltipTrigger delay="0" data-testid="wrapped">Wrapped</button>
					<div brnTooltipContent *brnTooltipPortal data-testid="wrapped-content">Wrapped</div>
				</span>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly inert = signal(false);
	public readonly scrollBehavior = signal<BrnScrollBehavior | undefined>(undefined);
	public readonly sideOffset = signal<number | undefined>(undefined);
	public readonly align = signal<'start' | 'center' | 'end' | undefined>(undefined);
	public readonly alignOffset = signal<number | undefined>(undefined);
	public readonly delay = signal(0);
	public readonly closeOnClick = signal(true);
	public readonly ariaDisabled = signal(false);
	public readonly completed: boolean[] = [];
	public readonly changes: boolean[] = [];
	public readonly tooltip = viewChild.required<BrnTooltip>('tip');
}

const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const ALIGNS = ['start', 'center', 'end'] as const;

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: grid; grid-template-columns: repeat(3, 30px); gap: 60px; padding: 100px">
			@for (place of places; track place.id) {
				<span brnTooltip defaultOpen [side]="place.side" [align]="place.align">
					<button brnTooltipTrigger [attr.aria-label]="place.id" style="width: 30px; height: 30px"></button>
					<div brnTooltipContent *brnTooltipPortal [attr.data-place]="place.id">Tip</div>
				</span>
			}
		</div>
	`,
})
class PlacesHost {
	public readonly places = SIDES.flatMap((side) => ALIGNS.map((align) => ({ id: `${side}-${align}`, side, align })));
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnTooltip defaultOpen side="bottom" [collisionPadding]="20">
			<button brnTooltipTrigger style="position: fixed; top: 100px; left: 0; width: 20px" data-testid="edge">E</button>
			<div brnTooltipContent *brnTooltipPortal data-testid="edge-content" style="width: 200px">Near the edge</div>
		</span>
	`,
})
class EdgeHost {}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnTooltipTrigger>Alone</button>
	`,
})
class LoneTrigger {}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTooltipContent>Alone</div>
	`,
})
class LoneContent {}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTooltip>
			<button brnTooltipTrigger>Save</button>
			<div brnTooltipContent>Outside the portal</div>
		</div>
	`,
})
class ContentWithoutPortal {}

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

function pointer(type: string, target: Element, relatedTarget: Element | null = null, pointerType = 'mouse'): void {
	target.dispatchEvent(new PointerEvent(type, { pointerType, relatedTarget, bubbles: type === 'pointerdown' }));
}

function moveTo(x: number, y: number): void {
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }));
}

function leave(id: string): void {
	pointer('pointerleave', get(id), get('after'));
	moveTo(0, 2000);
}

const isOpen = (id = 'content') => find(id)?.hasAttribute('data-open') === true;

describe('BrnTooltip parts and inputs', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;
	const style = document.createElement('style');

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		style.remove();
		fixture.destroy();
	});

	function animate(): void {
		style.textContent = `
			.tip { transition: opacity 300ms !important; }
			.tip[data-ending-style] { opacity: 0; }
		`;
		document.head.append(style);
	}

	it('renders its text and an arrow that is hidden from screen readers, on the side of the tooltip and centred [tt-106, tt-109, tt-111]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(get('content').textContent).toContain('Save the file');
		const arrow = get('arrow');
		expect(arrow.getAttribute('aria-hidden')).toBe('true');
		expect(arrow.getAttribute('data-side')).toBe('top');
		expect(arrow.hasAttribute('data-uncentered')).toBe(false);
	});

	it('opens at full opacity without starting an opacity transition from its own styles [tt-19]', async () => {
		style.textContent = '.tip { transition: opacity 200ms !important; opacity: 1; }';
		document.head.append(style);
		const started: string[] = [];
		const record = (event: TransitionEvent) => started.push(event.propertyName);
		document.addEventListener('transitionrun', record, true);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		const content = get('content');
		const running = content
			.getAnimations()
			.filter((animation) => (animation as CSSTransition).transitionProperty === 'opacity');
		expect({ opacity: Number(getComputedStyle(content).opacity), running: running.length }).toEqual({
			opacity: 1,
			running: 0,
		});
		await wait(250);
		document.removeEventListener('transitionrun', record, true);
		expect(started.filter((name) => name === 'opacity')).toEqual([]);
	});

	it('does not open for a touch pointer [tt-5]', async () => {
		pointer('pointerenter', get('trigger'), null, 'touch');
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
	});

	it('does not open when the trigger gets a pointerdown during the delay [tt-36]', async () => {
		host.delay.set(100);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		pointer('pointerdown', get('trigger'));
		await settle(fixture, 200);
		expect(find('content')).toBeNull();
	});

	it('still opens after a click during the delay when closeOnClick is off [tt-37]', async () => {
		host.delay.set(100);
		host.closeOnClick.set(false);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		get('trigger').click();
		await settle(fixture, 200);
		expect(isOpen()).toBe(true);
	});

	it('opens for a trigger that is marked aria-disabled [tt-103]', async () => {
		host.ariaDisabled.set(true);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(isOpen()).toBe(true);
	});

	it('survives the trip from the trigger to the tooltip and closes after the pointer leaves it [tt-47]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(get('content').style.pointerEvents).toBe('');
		pointer('pointerleave', get('trigger'), get('content'));
		pointer('pointerenter', get('content'));
		await settle(fixture, 30);
		expect(isOpen()).toBe(true);
		pointer('pointerleave', get('content'), get('after'));
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
	});

	it('stays open while the pointer crosses the gap to the tooltip and closes when it moves out of it [ngtt-29]', async () => {
		host.sideOffset.set(30);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		const trigger = get('trigger').getBoundingClientRect();
		get('trigger').dispatchEvent(
			new PointerEvent('pointerleave', {
				pointerType: 'mouse',
				relatedTarget: document.body,
				clientX: trigger.left + trigger.width / 2,
				clientY: trigger.top,
			}),
		);
		moveTo(trigger.left + trigger.width / 2, trigger.top - 15);
		await settle(fixture, 30);
		expect(isOpen()).toBe(true);
		moveTo(trigger.left - 200, trigger.top - 15);
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
	});

	it('lets pointer events through the tooltip and closes on the way to it with disableHoverablePopup [tt-28, tt-29, tt-48, ngtt-28]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(getComputedStyle(get('content')).pointerEvents).toBe('auto');
		leave('trigger');
		await settle(fixture, 20);

		host.inert.set(true);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(getComputedStyle(get('content')).pointerEvents).toBe('none');
		pointer('pointerleave', get('trigger'), get('content'));
		find('content')?.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
	});

	it('reports each change as complete when there is no animation [tt-136, tt-137]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(host.completed).toEqual([true]);
		leave('trigger');
		await settle(fixture, 30);
		expect(host.completed).toEqual([true, false]);
	});

	it('takes the trigger marks away as soon as the close starts, before the exit animation ends [tt-101]', async () => {
		animate();
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);
		leave('trigger');
		await settle(fixture, 30);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
		expect(get('trigger').hasAttribute('aria-describedby')).toBe(false);
	});

	it('opens again in the same element on a hover during its exit animation, then closes and opens as usual [ngtt-58, ngtt-59, old-tip-6]', async () => {
		animate();
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		const content = get('content');
		leave('trigger');
		await settle(fixture, 50);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(get('content')).toBe(content);
		expect(isOpen()).toBe(true);

		leave('trigger');
		await settle(fixture, 400);
		expect(find('content')).toBeNull();
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(isOpen()).toBe(true);
	});

	it('still closes on a trigger leave after the pointer entered the tooltip during its exit [old-tip-1]', async () => {
		animate();
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		leave('trigger');
		await settle(fixture, 30);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		pointer('pointerenter', get('content'));
		await settle(fixture, 400);
		expect(find('content')).toBeNull();

		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(isOpen()).toBe(true);
		leave('trigger');
		await settle(fixture, 400);
		expect(find('content')).toBeNull();
	});

	it('stays open past the old exit when it opens again during the exit and the pointer moves onto it [old-tip-2]', async () => {
		animate();
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		leave('trigger');
		await settle(fixture, 30);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		expect(isOpen()).toBe(true);
		pointer('pointerleave', get('trigger'), get('content'));
		pointer('pointerenter', get('content'));
		await settle(fixture, 600);
		expect(isOpen()).toBe(true);
		pointer('pointerleave', get('content'), get('after'));
		await settle(fixture, 400);
		expect(find('content')).toBeNull();
	});

	it('opens on keyboard focus, and not on focus moved by script after a mouse click [old-tip-3]', async () => {
		await userEvent.click(get('before'));
		get('trigger').focus();
		expect(document.activeElement).toBe(get('trigger'));
		await settle(fixture, 100);
		expect(find('content')).toBeNull();
		get('before').focus();
		await userEvent.tab();
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('trigger'));
		expect(isOpen()).toBe(true);
	});

	it('marks the tooltip data-instant focus for a focus open and not for a hover open [tt-32]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-instant')).toBe(false);
		leave('trigger');
		await settle(fixture, 20);

		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(get('content').getAttribute('data-instant')).toBe('focus');
	});

	it('marks the tooltip data-instant dismiss while Escape closes it [tt-2]', async () => {
		animate();
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 30);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		expect(get('content').getAttribute('data-instant')).toBe('dismiss');
	});

	it('stays open on a scroll by default and closes on one with scrollBehavior close [ngtt-70, ngtt-71]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 50);
		get('scroller').scrollTop = 20;
		await settle(fixture, 50);
		expect(isOpen()).toBe(true);
		leave('trigger');
		await settle(fixture, 20);

		host.scrollBehavior.set('close');
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 50);
		expect(isOpen()).toBe(true);
		get('scroller').scrollTop = 40;
		await settle(fixture, 50);
		expect(find('content')).toBeNull();
	});

	it('closes on a scroll when a wrapper directive configures the popover so [ngtt-72, ngtt-96]', async () => {
		pointer('pointerenter', get('wrapped'));
		await settle(fixture, 50);
		expect(isOpen('wrapped-content')).toBe(true);
		get('scroller').scrollTop = 20;
		await settle(fixture, 50);
		expect(find('wrapped-content')).toBeNull();
	});

	it('keeps the sideOffset gap, moves along by alignOffset and names the edge it grows from [tt-170, ngtt-51, ngtt-97, old-tip-17]', async () => {
		host.sideOffset.set(12);
		host.align.set('start');
		host.alignOffset.set(10);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 30);
		const trigger = get('trigger').getBoundingClientRect();
		const content = get('content').getBoundingClientRect();
		expect(Math.round(trigger.top - content.bottom)).toBe(12);
		expect(Math.round(content.left - trigger.left)).toBe(10);
		expect(get('content').parentElement?.style.getPropertyValue('--transform-origin')).toMatch(/px .*px/);
	});

	it('reports the close when its api closes it while it is open [tt-127]', async () => {
		host.tooltip().api.open();
		await settle(fixture, 20);
		expect(isOpen()).toBe(true);
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);
		host.tooltip().api.close();
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.changes).toEqual([true, false]);
	});
});

describe('BrnTooltip placements', () => {
	it('shows twelve tooltips at once, one for each side and alignment [ngtt-56]', async () => {
		const fixture = TestBed.createComponent(PlacesHost);
		await settle(fixture, 30);
		const shown = fixture.componentInstance.places.map((place) => {
			const content = document.querySelector<HTMLElement>(`[data-place="${place.id}"]`);
			return `${content?.getAttribute('data-side')}-${content?.getAttribute('data-align')}`;
		});
		expect(shown).toEqual(fixture.componentInstance.places.map((place) => place.id));
		expect(document.querySelectorAll('[role="tooltip"]')).toHaveLength(12);
		fixture.destroy();
	});
});

describe('BrnTooltip near an edge', () => {
	it('rests at its collisionPadding from the edge it would cross [tt-173]', async () => {
		const fixture = TestBed.createComponent(EdgeHost);
		await settle(fixture, 30);
		expect(Math.round(get('edge-content').getBoundingClientRect().left)).toBe(20);
		fixture.destroy();
	});
});

describe('BrnTooltip parts without a tooltip', () => {
	it('throws for a trigger with no tooltip and no handle [tt-100]', () => {
		const fixture = TestBed.createComponent(LoneTrigger);
		expect(() => fixture.detectChanges()).toThrowError(
			'BrnTooltip: brnTooltipTrigger must be placed inside an element with brnTooltip, or given a handle.',
		);
	});

	it('throws for content with no tooltip [tt-108]', () => {
		expect(() => TestBed.createComponent(LoneContent)).toThrowError(
			'BrnTooltip: brnTooltipContent must be placed inside an element with brnTooltip.',
		);
	});

	it('throws for content outside its own portal [tt-191, tt-192]', () => {
		expect(() => TestBed.createComponent(ContentWithoutPortal)).toThrowError(
			'BrnTooltip: brnTooltipContent must be placed inside an element with *brnTooltipPortal.',
		);
	});
});
