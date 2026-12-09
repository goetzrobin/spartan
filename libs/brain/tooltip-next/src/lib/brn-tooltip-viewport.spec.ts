import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnSideSetting } from '@spartan-ng/brain/popover-next';
import { brnPhysicalSide } from '@spartan-ng/brain/popover-next';
import { BrnTooltipImports, createBrnTooltipHandle } from '../index';

interface TriggerSpec {
	readonly key: string;
	readonly id: string;
	readonly payload: unknown;
	readonly top: number;
	readonly left: number;
}

const keyframes = (duration: string) => `
	[data-transitioning] [data-previous] { animation: brn-tip-out ${duration} ease-out forwards !important; }
	[data-transitioning] [data-current] { animation: brn-tip-in ${duration} ease-out forwards !important; }
	@keyframes brn-tip-out { from { transform: translateX(0); opacity: 1; } to { transform: translateX(-30%); opacity: 0; } }
	@keyframes brn-tip-in { from { transform: translateX(30%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
`;

const transitions = `
	[data-transitioning] [data-current] { transition: transform 10s linear, opacity 10s linear !important; }
	[data-transitioning] [data-current][data-starting-style] { transform: translateX(30%); opacity: 0; }
	[data-transitioning] [data-previous] { transition: transform 10s linear, opacity 10s linear !important; }
	[data-transitioning] [data-previous][data-ending-style] { transform: translateX(-30%); opacity: 0; }
`;

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@for (trigger of triggers(); track trigger.key; let index = $index) {
			<button
				brnTooltipTrigger
				[id]="trigger.id"
				[handle]="handle"
				[payload]="trigger.payload"
				[delay]="0"
				[closeDelay]="0"
				[attr.data-testid]="'trigger' + (index + 1)"
				style="position: absolute; width: 100px; height: 50px"
				[style.top.px]="trigger.top"
				[style.left.px]="trigger.left"
			>
				Trigger {{ index + 1 }}
			</button>
		}
		<span brnTooltip [handle]="handle" [keepMounted]="keep()" [defaultOpen]="defaultOpen()" defaultTriggerId="t1">
			<span brnTooltipContent *brnTooltipPortal="let tip; handle: handle" data-testid="popup">
				<div brnTooltipViewport data-testid="viewport">
					<ng-template brnTooltipViewportContent>
						@if (images()) {
							<img [attr.data-testid]="'image-' + tip.payload" src="about:blank" [alt]="tip.payload" />
						} @else {
							<span data-testid="content">Content {{ tip.payload }}</span>
						}
					</ng-template>
				</div>
			</span>
		</span>
	`,
})
class Shared {
	public readonly handle = createBrnTooltipHandle<unknown>();
	public readonly keep = signal(false);
	public readonly images = signal(false);
	public readonly defaultOpen = signal(false);
	public readonly triggers = signal<readonly TriggerSpec[]>([
		{ key: 'a', id: 't1', payload: 0, top: 10, left: 10 },
		{ key: 'b', id: 't2', payload: 1, top: 100, left: 200 },
		{ key: 'c', id: 't3', payload: 2, top: 10, left: 400 },
	]);
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="dir()">
			<span brnTooltip [open]="open()" [side]="side()" sideCollision="none" alignCollision="none">
				<button
					brnTooltipTrigger
					data-testid="trigger"
					[delay]="0"
					[closeDelay]="0"
					style="position: fixed; top: 200px; left: 300px"
				>
					Trigger
				</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="popup" positionerClass="brn-test-moving">
					@if (viewport()) {
						<div brnTooltipViewport data-testid="viewport">
							<span *brnTooltipViewportContent style="display: block; width: 80px; height: 20px">Content</span>
						</div>
					} @else {
						<span style="display: block; width: 80px; height: 20px">Content</span>
					}
				</span>
			</span>
		</div>
	`,
})
class Single {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly side = signal<BrnSideSetting>('top');
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
	public readonly viewport = signal(true);
}

const find = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const current = () => document.querySelector<HTMLElement>('[data-current]');
const previous = () => document.querySelector<HTMLElement>('[data-previous]');
const positioner = () => find('popup')?.parentElement ?? null;
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
const tokens = (element: HTMLElement | null) =>
	(element?.getAttribute('data-activation-direction') ?? '').split(' ').filter(Boolean);

function focusOn(id: string): void {
	(find(id) as HTMLElement).focus();
}

async function until(fixture: ComponentFixture<unknown>, check: () => boolean): Promise<void> {
	await vi.waitFor(
		async () => {
			fixture.detectChanges();
			await fixture.whenStable();
			expect(check()).toBe(true);
		},
		{ timeout: 4000, interval: 10 },
	);
}

const shows = (text: string) => () => current()?.textContent?.trim() === text;

describe('BrnTooltipViewport', () => {
	const style = document.createElement('style');

	beforeEach(() => {
		style.textContent = '';
		document.head.append(style);
	});

	afterEach(() => {
		style.remove();
		document.body.innerHTML = '';
	});

	async function shared(setup: (host: Shared) => void = () => undefined): Promise<ComponentFixture<Shared>> {
		const fixture = TestBed.createComponent(Shared);
		setup(fixture.componentInstance);
		fixture.detectChanges();
		await fixture.whenStable();
		return fixture;
	}

	it('renders the content in the current container, with no previous one and no transition attributes [tt-159]', async () => {
		const fixture = TestBed.createComponent(Single);
		fixture.componentInstance.open.set(true);
		await until(fixture, () => current() !== null);
		expect(current()?.textContent?.trim()).toBe('Content');
		expect(previous()).toBeNull();
		expect(find('viewport')?.hasAttribute('data-transitioning')).toBe(false);
		expect(find('viewport')?.hasAttribute('data-activation-direction')).toBe(false);
		fixture.destroy();
	});

	it('remounts the current container when the active trigger changes [tt-160]', async () => {
		const fixture = await shared((host) => {
			host.images.set(true);
		});
		focusOn('trigger1');
		await until(fixture, () => find('image-0') !== null);
		const first = find('image-0')?.closest('[data-current]');
		focusOn('trigger2');
		await until(fixture, () => find('image-1')?.closest('[data-current]') != null);
		expect(find('image-1')?.closest('[data-current]')).not.toBe(first);
		fixture.destroy();
	});

	it('does not start a transition when the open trigger is created again while the tooltip is closed and kept [tt-161]', async () => {
		const fixture = await shared((host) => {
			host.keep.set(true);
			host.defaultOpen.set(true);
		});
		await until(fixture, () => find('popup')?.hasAttribute('data-open') === true);
		fixture.componentInstance.handle.close();
		await until(fixture, () => find('popup')?.hasAttribute('data-closed') === true);
		fixture.componentInstance.triggers.update((triggers) =>
			triggers.map((trigger) => (trigger.id === 't1' ? { ...trigger, key: 'again' } : trigger)),
		);
		fixture.detectChanges();
		await fixture.whenStable();
		await frame();
		expect(find('popup')?.hasAttribute('data-closed')).toBe(true);
		expect(find('viewport')?.hasAttribute('data-transitioning')).toBe(false);
		expect(previous()).toBeNull();
		fixture.destroy();
	});

	const FROM_BOTTOM = { position: 'absolute', bottom: '0px', left: '0px' };
	const FROM_RIGHT = { position: 'absolute', top: '0px', right: '0px' };
	it.each([
		{ side: 'top', dir: 'ltr', expected: FROM_BOTTOM },
		{ side: 'top', dir: 'rtl', expected: FROM_BOTTOM },
		{ side: 'bottom', dir: 'ltr', expected: {} },
		{ side: 'bottom', dir: 'rtl', expected: {} },
		{ side: 'left', dir: 'ltr', expected: FROM_RIGHT },
		{ side: 'left', dir: 'rtl', expected: FROM_RIGHT },
		{ side: 'right', dir: 'ltr', expected: {} },
		{ side: 'right', dir: 'rtl', expected: {} },
		{ side: 'inline-start', dir: 'ltr', expected: FROM_RIGHT },
		{ side: 'inline-start', dir: 'rtl', expected: {} },
		{ side: 'inline-end', dir: 'ltr', expected: {} },
		{ side: 'inline-end', dir: 'rtl', expected: FROM_RIGHT },
	] as const)('anchors the popup for side=$side in $dir mode [tt-162]', async ({ side, dir, expected }) => {
		const fixture = TestBed.createComponent(Single);
		fixture.componentInstance.open.set(true);
		fixture.componentInstance.side.set(side);
		fixture.componentInstance.dir.set(dir);
		await until(fixture, () => positioner()?.getAttribute('data-side') === brnPhysicalSide(side, dir === 'rtl'));
		await until(fixture, () => (find('popup')?.style.position ?? '') === (expected.position ?? ''));
		const popup = find('popup') as HTMLElement;
		expect({
			position: popup.style.position,
			top: popup.style.top,
			right: popup.style.right,
			bottom: popup.style.bottom,
			left: popup.style.left,
		}).toEqual({ position: '', top: '', right: '', bottom: '', left: '', ...expected });
		fixture.destroy();
	});

	it('creates morphing containers during a switch and removes the previous one when the animations end [tt-163]', async () => {
		style.textContent = keyframes('0.3s');
		const fixture = await shared();
		focusOn('trigger1');
		await until(fixture, shows('Content 0'));
		const viewport = find('viewport');
		expect(viewport?.hasAttribute('data-transitioning')).toBe(false);
		focusOn('trigger2');
		await until(fixture, () => previous() !== null);
		expect(viewport?.getAttribute('data-transitioning')).toBe('');
		expect(tokens(viewport)).toEqual(['right', 'down']);
		expect(previous()?.hasAttribute('inert')).toBe(true);
		expect(previous()?.textContent?.trim()).toBe('Content 0');
		expect(previous()?.style.getPropertyValue('--popup-width')).toMatch(/^\d+(?:\.\d+)?px$/);
		expect(previous()?.style.getPropertyValue('--popup-height')).toMatch(/^\d+(?:\.\d+)?px$/);
		expect(current()?.textContent?.trim()).toBe('Content 1');
		await until(fixture, () => previous() === null);
		expect(viewport?.hasAttribute('data-transitioning')).toBe(false);
		fixture.destroy();
	});

	it('sets data-activation-direction from the previous to the new trigger [tt-164]', async () => {
		style.textContent = keyframes('0.2s');
		const fixture = await shared((host) => {
			host.triggers.set([
				{ key: 'a', id: 't1', payload: 0, top: 100, left: 200 },
				{ key: 'b', id: 't2', payload: 1, top: 10, left: 10 },
			]);
		});
		focusOn('trigger1');
		await until(fixture, shows('Content 0'));
		focusOn('trigger2');
		await until(fixture, () => tokens(find('viewport')).join(' ') === 'left up');
		fixture.destroy();
	});

	it('creates morphing containers again after a kept-mounted tooltip closes and reopens [tt-165]', async () => {
		style.textContent = keyframes('0.2s');
		const fixture = await shared((host) => {
			host.keep.set(true);
		});
		focusOn('trigger1');
		await until(fixture, shows('Content 0'));
		focusOn('trigger2');
		await until(fixture, () => previous() !== null);
		await until(fixture, () => previous() === null);
		fixture.componentInstance.handle.close();
		await until(fixture, () => find('popup')?.hasAttribute('data-closed') === true);
		await until(fixture, () => find('popup')?.hasAttribute('data-ending-style') === false);
		(document.activeElement as HTMLElement | null)?.blur();
		focusOn('trigger1');
		await until(fixture, shows('Content 0'));
		focusOn('trigger2');
		await until(fixture, () => previous() !== null);
		expect(previous()?.textContent?.trim()).toBe('Content 0');
		expect(current()?.textContent?.trim()).toBe('Content 1');
		fixture.destroy();
	});

	it('shows the latest content after rapid trigger changes [tt-166]', async () => {
		style.textContent = keyframes('0.2s');
		const fixture = await shared();
		focusOn('trigger1');
		focusOn('trigger2');
		focusOn('trigger3');
		focusOn('trigger1');
		await until(fixture, shows('Content 0'));
		await until(fixture, () => previous() === null);
		expect(current()?.textContent?.trim()).toBe('Content 0');
		fixture.destroy();
	});

	it('keeps the latest transition active during rapid trigger changes [tt-167]', async () => {
		style.textContent = keyframes('10s');
		const fixture = await shared();
		focusOn('trigger1');
		await until(fixture, shows('Content 0'));
		focusOn('trigger2');
		await until(fixture, () => shows('Content 1')() && current()?.getAnimations().length === 1);
		await frame();
		focusOn('trigger3');
		await until(fixture, shows('Content 2'));
		await frame();
		expect(current()?.getAnimations()).toHaveLength(1);
		expect(find('viewport')?.getAttribute('data-transitioning')).toBe('');
		expect(previous()?.textContent?.trim()).toBe('Content 1');
		await until(fixture, () => previous()?.getAttribute('data-ending-style') === '');
		expect(current()?.hasAttribute('data-starting-style')).toBe(false);
		fixture.destroy();
	});

	it('cleans up the transition when a late payload remounts the current container [tt-168]', async () => {
		style.textContent = transitions;
		const fixture = await shared((host) => {
			host.triggers.set([
				{ key: 'a', id: 't1', payload: undefined, top: 10, left: 10 },
				{ key: 'b', id: 't2', payload: undefined, top: 100, left: 200 },
			]);
		});
		focusOn('trigger1');
		await until(fixture, () => current() !== null);
		focusOn('trigger2');
		await until(fixture, () => previous() !== null);
		await until(fixture, () => (previous()?.getAnimations().length ?? 0) >= 1);
		await until(fixture, () => (current()?.getAnimations().length ?? 0) >= 1);
		await frame();
		await frame();
		const before = current();
		fixture.componentInstance.triggers.update(
			([first, second]) => [first, { ...second, payload: 'ready' }] as unknown as readonly TriggerSpec[],
		);
		await until(fixture, () => current() !== before);
		expect(current()?.textContent?.trim()).toBe('Content ready');
		await until(fixture, () => (current()?.getAnimations().length ?? 0) >= 1);
		for (let index = 0; index < 4; index += 1) await frame();
		expect(previous()).not.toBeNull();
		await vi.waitFor(
			async () => {
				for (const element of document.querySelectorAll('[data-previous], [data-current]')) {
					for (const animation of element.getAnimations()) animation.finish();
				}
				fixture.detectChanges();
				await fixture.whenStable();
				expect(previous()).toBeNull();
			},
			{ timeout: 4000, interval: 20 },
		);
		await until(fixture, () => find('viewport')?.hasAttribute('data-transitioning') === false);
		fixture.destroy();
	});

	it('anchors the positioner from its far edge while it transitions [tt-114]', async () => {
		style.textContent = '.brn-test-moving { transition: transform 100ms !important; }';
		const fixture = TestBed.createComponent(Single);
		fixture.componentInstance.side.set('left');
		fixture.detectChanges();
		await fixture.whenStable();
		focusOn('trigger');
		await until(fixture, () => positioner()?.getAttribute('data-side') === 'left');
		await until(fixture, () => positioner()?.style.right !== '');
		expect(positioner()?.style.left).toBe('');
		fixture.destroy();
	});

	it('mirrors the instant animation type of the tooltip [tt-115]', async () => {
		const fixture = TestBed.createComponent(Single);
		fixture.detectChanges();
		await fixture.whenStable();
		focusOn('trigger');
		await until(fixture, () => find('viewport')?.getAttribute('data-instant') === 'focus');
		expect(find('popup')?.getAttribute('data-instant')).toBe('focus');
		fixture.destroy();
	});

	it('leaves no inline scale on the popup after a trigger switch [tt-152]', async () => {
		style.textContent = keyframes('0.2s');
		const fixture = await shared();
		focusOn('trigger1');
		await until(fixture, shows('Content 0'));
		const scales: string[] = [];
		const observer = new MutationObserver(() => {
			scales.push(find('popup')?.style.scale ?? '');
		});
		observer.observe(find('popup') as HTMLElement, { attributes: true, attributeFilter: ['style'] });
		focusOn('trigger2');
		await until(fixture, () => shows('Content 1')() && previous() === null);
		observer.disconnect();
		expect(scales.filter((scale) => scale !== '')).toEqual([]);
		expect(find('popup')?.style.scale).toBe('');
		fixture.destroy();
	});

	it('places by top and left with a viewport [tt-177]', async () => {
		const fixture = TestBed.createComponent(Single);
		fixture.componentInstance.open.set(true);
		fixture.componentInstance.side.set('bottom');
		await until(fixture, () => positioner()?.getAttribute('data-side') === 'bottom');
		await until(fixture, () => positioner()?.style.transform === '' && positioner()?.style.top !== '');
		expect(positioner()?.style.left).toMatch(/px$/);
		fixture.destroy();
	});

	it('places by a transform without a viewport and by top and left with one, again on each change [tt-178]', async () => {
		const fixture = TestBed.createComponent(Single);
		fixture.componentInstance.open.set(true);
		fixture.componentInstance.side.set('bottom');
		fixture.componentInstance.viewport.set(false);
		await until(fixture, () => /^translate\(/.test(positioner()?.style.transform ?? ''));
		const translated = positioner()?.style.transform;
		fixture.componentInstance.viewport.set(true);
		await until(fixture, () => positioner()?.style.transform === '' && positioner()?.style.top !== '0px');
		const top = positioner()?.style.top;
		expect(translated).toContain(top);
		fixture.componentInstance.viewport.set(false);
		await until(fixture, () => positioner()?.style.transform === translated);
		fixture.destroy();
	});
});
