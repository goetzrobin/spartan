import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { createBrnMenuHandle } from './brn-menu-handle';

interface Place {
	readonly top: number;
	readonly left: number;
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@for (trigger of triggers(); track trigger.id) {
			<button
				brnMenuTrigger
				[handle]="handle"
				[payload]="trigger.payload"
				[id]="trigger.id"
				[style.position]="'absolute'"
				[style.top.px]="trigger.top"
				[style.left.px]="trigger.left"
				style="width: 100px; height: 50px"
			>
				{{ trigger.id }}
			</button>
		}
		<div brnMenu #menu="brnMenu" [handle]="handle" [keepMounted]="keepMounted()" [modal]="false">
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuViewport data-testid="viewport">
					<ng-template brnMenuViewportContent>
						@if (images()) {
							<img [attr.data-testid]="'image-' + menu.payload()" src="about:blank" [alt]="menu.payload()" />
						} @else {
							<div data-testid="content">Content {{ menu.payload() }}</div>
						}
					</ng-template>
				</div>
			</div>
		</div>
	`,
})
class Shared {
	public readonly handle = createBrnMenuHandle<unknown>();
	public readonly keepMounted = signal(false);
	public readonly images = signal(false);
	public readonly triggers = signal<readonly (Place & { readonly id: string; readonly payload: unknown })[]>([
		{ id: 'trigger1', payload: 0, top: 10, left: 10 },
		{ id: 'trigger2', payload: 1, top: 100, left: 200 },
	]);

	public place(first: Place, second: Place): void {
		this.triggers.set([
			{ id: 'trigger1', payload: 0, ...first },
			{ id: 'trigger2', payload: 1, ...second },
		]);
	}

	public three(): void {
		this.triggers.set([1, 2, 3].map((n) => ({ id: `trigger${n}`, payload: n, top: 10, left: n * 120 })));
	}
}

const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const one = (selector: string) => document.querySelector<HTMLElement>(selector);
const current = () => one('[data-current]');
const previous = () => one('[data-previous]');
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

function tokens(viewport: HTMLElement | null): string[] {
	return (viewport?.getAttribute('data-activation-direction') ?? '').split(' ').filter(Boolean);
}

function press(id: string): void {
	const element = document.getElementById(id) as HTMLElement;
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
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

const morphAnimations = (duration: string) => `
	[data-transitioning] [data-previous] { animation: brn-slide-out ${duration} ease-out forwards !important; }
	[data-transitioning] [data-current] { animation: brn-slide-in ${duration} ease-out forwards !important; }
	@keyframes brn-slide-out { from { transform: translateX(0); opacity: 1; } to { transform: translateX(-30%); opacity: 0; } }
	@keyframes brn-slide-in { from { transform: translateX(30%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
`;

const MORPH_TRANSITIONS = `
	[data-transitioning] [data-current] { transition: transform 10s linear, opacity 10s linear !important; }
	[data-transitioning] [data-current][data-starting-style] { transform: translateX(30%); opacity: 0; }
	[data-transitioning] [data-previous] { transition: transform 10s linear, opacity 10s linear !important; }
	[data-transitioning] [data-previous][data-ending-style] { transform: translateX(-30%); opacity: 0; }
`;

describe('BrnMenuViewport conformance', () => {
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

	const shows = (text: string) => () => current()?.textContent?.trim() === text;

	it('remounts the `current` container when the active trigger changes [menu-661]', async () => {
		const fixture = await shared((host) => {
			host.images.set(true);
		});
		press('trigger1');
		await until(fixture, () => byTestId('image-0') !== null);
		const first = byTestId('image-0')?.closest('[data-current]');
		expect(first).not.toBeNull();
		press('trigger2');
		await until(fixture, () => byTestId('image-1')?.closest('[data-current]') != null);
		expect(byTestId('image-1')?.closest('[data-current]')).not.toBe(first);
		fixture.destroy();
	});

	describe('morphing containers', () => {
		it('creates morphing containers during transitions [menu-664]', async () => {
			style.textContent = morphAnimations('0.3s');
			const fixture = await shared();
			press('trigger1');
			await until(fixture, shows('Content 0'));
			const viewport = byTestId('viewport');
			expect(viewport?.hasAttribute('data-transitioning')).toBe(false);
			expect(viewport?.hasAttribute('data-activation-direction')).toBe(false);

			press('trigger2');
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
			expect(current()?.textContent?.trim()).toBe('Content 1');
			fixture.destroy();
		});

		it('sets `data-activation-direction` from the previous to the new trigger [menu-665]', async () => {
			style.textContent = morphAnimations('0.2s');
			const fixture = await shared((host) => {
				host.place({ top: 100, left: 200 }, { top: 10, left: 10 });
			});
			press('trigger1');
			await until(fixture, shows('Content 0'));
			press('trigger2');
			await until(fixture, () => tokens(byTestId('viewport')).join(' ') === 'left up');
			fixture.destroy();
		});

		it('creates morphing containers after a kept-mounted popup closes and reopens [menu-666]', async () => {
			style.textContent = morphAnimations('0.2s');
			const fixture = await shared((host) => {
				host.keepMounted.set(true);
			});
			press('trigger1');
			await until(fixture, shows('Content 0'));
			press('trigger2');
			await until(fixture, () => previous() !== null);
			await until(fixture, () => previous() === null);

			fixture.componentInstance.handle.close();
			await until(fixture, () => byTestId('popup')?.hasAttribute('data-closed') === true);
			await until(fixture, () => byTestId('popup')?.hasAttribute('data-ending-style') === false);

			press('trigger1');
			await until(fixture, shows('Content 0'));
			press('trigger2');
			await until(fixture, () => previous() !== null);
			expect(previous()?.textContent?.trim()).toBe('Content 0');
			expect(current()?.textContent?.trim()).toBe('Content 1');
			fixture.destroy();
		});

		it('shows the latest content after rapid trigger changes [menu-667]', async () => {
			style.textContent = morphAnimations('0.2s');
			const fixture = await shared((host) => {
				host.three();
			});
			press('trigger1');
			press('trigger2');
			press('trigger3');
			press('trigger1');
			await until(fixture, shows('Content 1'));
			await until(fixture, () => previous() === null);
			expect(current()?.textContent?.trim()).toBe('Content 1');
			fixture.destroy();
		});

		it('keeps the latest transition active during rapid trigger changes [menu-668]', async () => {
			style.textContent = morphAnimations('10s');
			const fixture = await shared((host) => {
				host.three();
			});
			press('trigger1');
			await until(fixture, shows('Content 1'));
			press('trigger2');
			await until(fixture, () => shows('Content 2')() && current()?.getAnimations().length === 1);
			await frame();

			press('trigger3');
			await until(fixture, shows('Content 3'));
			await frame();
			expect(current()?.getAnimations()).toHaveLength(1);
			expect(byTestId('viewport')?.getAttribute('data-transitioning')).toBe('');
			expect(previous()?.textContent?.trim()).toBe('Content 2');
			await until(fixture, () => previous()?.getAttribute('data-ending-style') === '');
			expect(current()?.hasAttribute('data-starting-style')).toBe(false);
			fixture.destroy();
		});

		it('cleans up the transition when a lagging payload remounts the current container [menu-669]', async () => {
			style.textContent = MORPH_TRANSITIONS;
			const fixture = await shared((host) => {
				host.triggers.set([
					{ id: 'trigger1', payload: undefined, top: 10, left: 10 },
					{ id: 'trigger2', payload: undefined, top: 100, left: 200 },
				]);
			});
			press('trigger1');
			await until(fixture, () => current() !== null);
			press('trigger2');
			await until(fixture, () => previous() !== null);
			await until(fixture, () => (previous()?.getAnimations().length ?? 0) >= 1);
			await until(fixture, () => (current()?.getAnimations().length ?? 0) >= 1);
			await frame();
			await frame();

			const before = current();
			fixture.componentInstance.triggers.update((triggers) =>
				triggers.map((trigger) => (trigger.id === 'trigger2' ? { ...trigger, payload: 'ready' } : trigger)),
			);
			await until(fixture, () => current() !== before);
			expect(current()?.textContent?.trim()).toBe('Content ready');
			await until(fixture, () => (current()?.getAnimations().length ?? 0) >= 1);
			await frame();
			await frame();
			await frame();
			await frame();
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
			await until(fixture, () => byTestId('viewport')?.hasAttribute('data-transitioning') === false);
			fixture.destroy();
		});
	});
});
