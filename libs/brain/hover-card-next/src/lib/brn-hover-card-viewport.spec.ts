import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnHoverCardImports, createBrnHoverCardHandle } from '../index';
import { find, get, pointer, settle } from './brn-hover-card-test-helpers';

interface TriggerSpec {
	readonly key: string;
	readonly id: string;
	readonly payload: unknown;
	readonly top: number;
	readonly left: number;
}

const keyframes = (duration: string) => `
	[data-transitioning] [data-previous] { animation: brn-viewport-out ${duration} ease-out forwards !important; }
	[data-transitioning] [data-current] { animation: brn-viewport-in ${duration} ease-out forwards !important; }
	@keyframes brn-viewport-out { from { transform: translateX(0); opacity: 1; } to { transform: translateX(-30%); opacity: 0; } }
	@keyframes brn-viewport-in { from { transform: translateX(30%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
`;

const transitions = `
	[data-transitioning] [data-current] { transition: transform 10s linear, opacity 10s linear !important; }
	[data-transitioning] [data-current][data-starting-style] { transform: translateX(30%); opacity: 0; }
	[data-transitioning] [data-previous] { transition: transform 10s linear, opacity 10s linear !important; }
	[data-transitioning] [data-previous][data-ending-style] { transform: translateX(-30%); opacity: 0; }
`;

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@for (trigger of triggers(); track trigger.key; let index = $index) {
			<a
				brnHoverCardTrigger
				href="#"
				[id]="trigger.id"
				[handle]="handle"
				[payload]="trigger.payload"
				[delay]="0"
				[closeDelay]="50"
				[attr.data-testid]="'trigger' + (index + 1)"
				style="position: absolute; width: 100px; height: 50px"
				[style.top.px]="trigger.top"
				[style.left.px]="trigger.left"
			>
				Trigger {{ index + 1 }}
			</a>
		}
		<div
			brnHoverCard
			[handle]="handle"
			[keepMounted]="keep()"
			[defaultOpen]="defaultOpen()"
			defaultTriggerId="t1"
			(openChange)="changes.push($event)"
		>
			<div brnHoverCardContent *brnHoverCardPortal="let card; handle: handle" data-testid="popup">
				<div brnHoverCardViewport data-testid="viewport">
					<ng-template brnHoverCardViewportContent>
						@if (card.payload === 'first') {
							<img data-testid="payload-image-1" src="about:blank" alt="Preview 1" />
						}
						@if (card.payload === 'second') {
							<img data-testid="payload-image-2" src="about:blank" alt="Preview 2" />
						}
						<img data-testid="picture" alt="" [attr.data-payload]="card.payload" />
						<span data-testid="content" id="card-label">Content {{ card.payload }}</span>
						<i data-testid="late">{{ late() }}</i>
						<input type="radio" name="card-choice" data-testid="choice" aria-label="Choice" checked />
					</ng-template>
				</div>
			</div>
		</div>
	`,
})
class Host {
	public readonly handle = createBrnHoverCardHandle<unknown>();
	public readonly triggers = signal<readonly TriggerSpec[]>([
		{ key: 'a', id: 't1', payload: 0, top: 10, left: 10 },
		{ key: 'b', id: 't2', payload: 1, top: 100, left: 200 },
		{ key: 'c', id: 't3', payload: 2, top: 10, left: 400 },
	]);
	public readonly keep = signal(false);
	public readonly late = signal('');
	public readonly defaultOpen = signal(false);
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard>
			<a brnHoverCardTrigger href="#">Trigger</a>
			<div brnHoverCardViewport></div>
		</div>
	`,
})
class Outside {}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCardViewport></div>
	`,
})
class Alone {}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard [open]="true" style="position: fixed; top: 0; left: 200px">
			<a
				brnHoverCardTrigger
				href="#"
				data-testid="anchor"
				style="display: block; width: 72px; height: 36px; box-sizing: border-box"
			>
				Anchor
			</a>
			<div brnHoverCardContent *brnHoverCardPortal data-testid="card">
				@if (viewport()) {
					<div brnHoverCardViewport style="width: 120px; height: 40px">
						<span *brnHoverCardViewportContent>Content</span>
					</div>
				} @else {
					<div style="width: 52px; height: 24px"></div>
				}
			</div>
		</div>
	`,
})
class Positioned {
	public readonly viewport = signal(false);
}

const previous = () => document.querySelector<HTMLElement>('[data-previous]');
const current = () => document.querySelector<HTMLElement>('[data-current]');
const tokens = (element: HTMLElement) =>
	(element.getAttribute('data-activation-direction') ?? '').split(' ').filter(Boolean);

async function until(fixture: ComponentFixture<unknown>, check: () => boolean, ms = 3000): Promise<void> {
	await vi.waitFor(
		async () => {
			await settle(fixture);
			expect(check()).toBe(true);
		},
		{ timeout: ms, interval: 10 },
	);
}

async function frame(): Promise<void> {
	await new Promise<void>((resolve) => {
		requestAnimationFrame(() => {
			resolve();
		});
	});
}

function activate(id: string, from: string | null = null): void {
	if (from !== null) pointer('pointerleave', get(from), get(id));
	pointer('pointerenter', get(id));
}

describe('BrnHoverCardViewport', () => {
	const style = document.createElement('style');

	beforeEach(() => {
		document.head.append(style);
	});

	afterEach(() => {
		style.textContent = '';
		style.remove();
	});

	function create(setup: (host: Host) => void = () => undefined): ComponentFixture<Host> {
		const fixture = TestBed.createComponent(Host);
		setup(fixture.componentInstance);
		return fixture;
	}

	it('renders the content in the current container and nothing else [pc-104]', async () => {
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content') !== null);
		const container = get('content').closest('[data-current]');
		expect(container).not.toBeNull();
		expect(container?.textContent.trim()).toBe('Content 0');
		expect(previous()).toBeNull();
		expect(get('viewport').hasAttribute('data-transitioning')).toBe(false);
		expect(get('viewport').hasAttribute('data-activation-direction')).toBe(false);
		fixture.destroy();
	});

	it('remounts the current container when the active trigger changes [pc-105]', async () => {
		const fixture = create((host) => {
			host.triggers.set([
				{ key: 'a', id: 't1', payload: 'first', top: 10, left: 10 },
				{ key: 'b', id: 't2', payload: 'second', top: 100, left: 200 },
			]);
		});
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('payload-image-1') !== null);
		const first = get('payload-image-1').closest('[data-current]');
		expect(first).not.toBeNull();
		activate('trigger2', 'trigger1');
		await until(fixture, () => find('payload-image-2')?.closest('[data-current]') != null);
		expect(get('payload-image-2').closest('[data-current]')).not.toBe(first);
		fixture.destroy();
	});

	it('does not start a transition when the open trigger is created again while the card is closed and kept [pc-106]', async () => {
		const fixture = create((host) => {
			host.keep.set(true);
			host.defaultOpen.set(true);
		});
		await settle(fixture, 20);
		await until(fixture, () => get('popup').hasAttribute('data-open'));
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => get('popup').hasAttribute('data-closed'));
		fixture.componentInstance.triggers.update((triggers) =>
			triggers.map((trigger) => (trigger.id === 't1' ? { ...trigger, key: 'again' } : trigger)),
		);
		await settle(fixture, 20);
		expect(get('popup').hasAttribute('data-closed')).toBe(true);
		expect(get('viewport').hasAttribute('data-transitioning')).toBe(false);
		expect(previous()).toBeNull();
		fixture.destroy();
	});

	it('shows the previous content in a frozen container while the new content comes in [pc-108]', async () => {
		style.textContent = keyframes('0.3s');
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		const viewport = get('viewport');
		expect(viewport.hasAttribute('data-transitioning')).toBe(false);
		expect(viewport.hasAttribute('data-activation-direction')).toBe(false);

		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		const before = previous();
		expect(viewport.getAttribute('data-transitioning')).toBe('');
		expect(tokens(viewport)).toEqual(['right', 'down']);
		expect(before?.hasAttribute('inert')).toBe(true);
		expect(before?.textContent.trim()).toBe('Content 0');
		expect(before?.style.getPropertyValue('--popup-width')).toMatch(/^\d+(?:\.\d+)?px$/);
		expect(before?.style.getPropertyValue('--popup-height')).toMatch(/^\d+(?:\.\d+)?px$/);
		expect(current()?.textContent.trim()).toBe('Content 1');

		await until(fixture, () => previous() === null);
		expect(viewport.hasAttribute('data-transitioning')).toBe(false);
		expect(current()?.textContent.trim()).toBe('Content 1');
		fixture.destroy();
	});

	it('names the direction from the previous trigger to the new one [pc-109]', async () => {
		style.textContent = keyframes('0.2s');
		const fixture = create((host) => {
			host.triggers.set([
				{ key: 'a', id: 't1', payload: 0, top: 100, left: 200 },
				{ key: 'b', id: 't2', payload: 1, top: 10, left: 10 },
			]);
		});
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		activate('trigger2', 'trigger1');
		await until(fixture, () => tokens(get('viewport')).join(' ') === 'left up');
		fixture.destroy();
	});

	it('names the direction from where both triggers are now, after the page scrolled [pc-109]', async () => {
		style.textContent = keyframes('0.2s');
		const spacer = document.createElement('div');
		spacer.style.height = '3000px';
		document.body.append(spacer);
		try {
			const fixture = create();
			await settle(fixture);
			activate('trigger1');
			await until(fixture, () => find('content')?.textContent === 'Content 0');
			window.scrollTo(0, 300);
			await settle(fixture, 20);
			expect(window.scrollY).toBe(300);
			expect(get('popup').hasAttribute('data-open')).toBe(true);
			activate('trigger2', 'trigger1');
			await until(fixture, () => tokens(get('viewport')).join(' ') === 'right down');
			fixture.destroy();
		} finally {
			window.scrollTo(0, 0);
			spacer.remove();
		}
	});

	it('morphs again after a kept-mounted card closes and opens [pc-110]', async () => {
		style.textContent = keyframes('0.2s');
		const fixture = create((host) => {
			host.keep.set(true);
		});
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		await until(fixture, () => previous() === null);

		fixture.componentInstance.handle.close();
		await until(
			fixture,
			() => get('popup').hasAttribute('data-closed') && !get('popup').hasAttribute('data-ending-style'),
		);
		pointer('pointerleave', get('trigger2'), document.body);

		activate('trigger1');
		await until(fixture, () => get('popup').hasAttribute('data-open') && current()?.textContent.trim() === 'Content 0');
		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		expect(previous()?.textContent.trim()).toBe('Content 0');
		expect(current()?.textContent.trim()).toBe('Content 1');
		fixture.destroy();
	});

	it('shows the latest content after quick trigger changes [pc-111]', async () => {
		style.textContent = keyframes('0.2s');
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await settle(fixture);
		activate('trigger2', 'trigger1');
		await settle(fixture);
		activate('trigger3', 'trigger2');
		await settle(fixture);
		activate('trigger1', 'trigger3');
		await until(fixture, () => previous() === null && current()?.textContent.trim() === 'Content 0');
		expect(get('popup').hasAttribute('data-open')).toBe(true);
		fixture.destroy();
	});

	it('keeps the latest morph running through quick trigger changes [pc-112]', async () => {
		style.textContent = keyframes('10s');
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		activate('trigger2', 'trigger1');
		await until(
			fixture,
			() => current()?.textContent.trim() === 'Content 1' && current()?.getAnimations().length === 1,
		);
		await frame();

		activate('trigger3', 'trigger2');
		await settle(fixture);
		expect(current()?.textContent.trim()).toBe('Content 2');
		expect(current()?.getAnimations()).toHaveLength(1);
		expect(get('viewport').getAttribute('data-transitioning')).toBe('');
		expect(previous()?.textContent.trim()).toBe('Content 1');

		await until(fixture, () => previous()?.getAttribute('data-ending-style') === '');
		expect(current()?.hasAttribute('data-starting-style')).toBe(false);
		fixture.destroy();
	});

	it('restarts the entry when a late payload remounts the current container, and keeps the exit [pc-113]', async () => {
		style.textContent = transitions;
		const fixture = create((host) => {
			host.triggers.set([
				{ key: 'a', id: 't1', payload: undefined, top: 10, left: 10 },
				{ key: 'b', id: 't2', payload: undefined, top: 100, left: 200 },
			]);
		});
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => current() !== null && get('popup').hasAttribute('data-open'));
		activate('trigger2', 'trigger1');
		await until(fixture, () => (previous()?.getAnimations().length ?? 0) >= 1);
		await until(fixture, () => (current()?.getAnimations().length ?? 0) >= 1);
		await frame();
		await frame();
		const before = current();

		fixture.componentInstance.triggers.update((triggers) =>
			triggers.map((trigger) => (trigger.id === 't2' ? { ...trigger, payload: 'ready' } : trigger)),
		);
		await until(fixture, () => current() !== before);
		expect(current()?.textContent.trim()).toBe('Content ready');
		await until(fixture, () => (current()?.getAnimations().length ?? 0) >= 1);
		for (let count = 0; count < 4; count++) await frame();
		expect(previous()).not.toBeNull();

		await until(fixture, () => {
			for (const element of document.querySelectorAll('[data-previous], [data-current]')) {
				for (const animation of element.getAnimations()) animation.finish();
			}
			return previous() === null;
		});
		await until(fixture, () => !get('viewport').hasAttribute('data-transitioning'));
		fixture.destroy();
	});

	it('starts every switch with a new user element in the current container [pc-105]', async () => {
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => current()?.querySelector('[data-testid="picture"]') != null);
		const first = current()?.querySelector('[data-testid="picture"]');
		activate('trigger2', 'trigger1');
		await until(
			fixture,
			() => current()?.querySelector('[data-testid="picture"]')?.getAttribute('data-payload') === '1',
		);
		expect(current()?.querySelector('[data-testid="picture"]')).not.toBe(first);
		fixture.destroy();
	});

	it('remounts once for a late payload and not again when it changes back [pc-113]', async () => {
		const fixture = create((host) => {
			host.triggers.set([
				{ key: 'a', id: 't1', payload: undefined, top: 10, left: 10 },
				{ key: 'b', id: 't2', payload: undefined, top: 100, left: 200 },
			]);
		});
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => current() !== null && get('popup').hasAttribute('data-open'));
		activate('trigger2', 'trigger1');
		await until(fixture, () => current()?.textContent.trim() === 'Content');
		const pending = current()?.querySelector('[data-testid="picture"]');
		const setPayload = (payload: unknown) =>
			fixture.componentInstance.triggers.update((triggers) =>
				triggers.map((trigger) => (trigger.id === 't2' ? { ...trigger, payload } : trigger)),
			);
		setPayload('ready');
		await until(fixture, () => current()?.textContent.trim() === 'Content ready');
		const late = current()?.querySelector('[data-testid="picture"]');
		expect(late).not.toBe(pending);
		setPayload(undefined);
		await until(fixture, () => current()?.textContent.trim() === 'Content');
		expect(current()?.querySelector('[data-testid="picture"]')).toBe(late);
		fixture.destroy();
	});

	it('reopens on the same trigger with the payload that came while it was closed, and does not remount later', async () => {
		const fixture = create((host) => {
			host.keep.set(true);
			host.triggers.set([
				{ key: 'a', id: 't1', payload: undefined, top: 10, left: 10 },
				{ key: 'b', id: 't2', payload: undefined, top: 100, left: 200 },
			]);
		});
		const setPayload = (payload: unknown) =>
			fixture.componentInstance.triggers.update((triggers) =>
				triggers.map((trigger) => (trigger.id === 't2' ? { ...trigger, payload } : trigger)),
			);
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => current() !== null && get('popup').hasAttribute('data-open'));
		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() === null && current()?.textContent.trim() === 'Content');
		fixture.componentInstance.handle.close();
		await until(fixture, () => get('popup').hasAttribute('data-closed'));
		setPayload('ready');
		await settle(fixture, 20);
		pointer('pointerenter', get('trigger2'));
		await until(fixture, () => get('popup').hasAttribute('data-open') && previous() === null);
		await until(fixture, () => current()?.textContent.trim() === 'Content ready');
		const reopened = current()?.querySelector('[data-testid="picture"]');
		setPayload('edited');
		await until(fixture, () => current()?.textContent.trim() === 'Content edited');
		expect(current()?.querySelector('[data-testid="picture"]')).toBe(reopened);
		fixture.destroy();
	});

	it('keeps the previous content while the card closes during a morph', async () => {
		style.textContent =
			keyframes('0.6s') +
			'[data-testid="popup"][data-ending-style] { animation: brn-viewport-out 0.6s ease-out forwards !important; }';
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		fixture.componentInstance.handle.close();
		await until(fixture, () => get('popup').hasAttribute('data-ending-style'));
		expect(previous()?.textContent.trim()).toBe('Content 0');
		fixture.destroy();
	});

	it('leaves no copied id in the previous content', async () => {
		style.textContent = keyframes('0.6s');
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		expect(document.querySelectorAll('#card-label')).toHaveLength(1);
		expect(document.getElementById('card-label')?.closest('[data-current]')).not.toBeNull();
		expect(previous()?.querySelector('[id]')).toBeNull();
		fixture.destroy();
	});

	it('shows only the hover card instant values while switching triggers', async () => {
		style.textContent = keyframes('0.6s');
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		expect(get('viewport').hasAttribute('data-instant')).toBe(false);
		expect(get('popup').hasAttribute('data-instant')).toBe(false);
		fixture.destroy();
	});

	it('keeps the live radio checked while a clone of it is in the previous content', async () => {
		style.textContent = keyframes('0.6s');
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		const live = current()?.querySelector<HTMLInputElement>('[data-testid="choice"]');
		const cloned = previous()?.querySelector<HTMLInputElement>('[data-testid="choice"]');
		expect(live?.checked).toBe(true);
		expect(cloned?.hasAttribute('name')).toBe(false);
		fixture.destroy();
	});

	it('does not wait for a late payload when the previous trigger is gone, even for a null payload', async () => {
		const fixture = create((host) => {
			host.triggers.set([
				{ key: 'a', id: 't1', payload: null, top: 10, left: 10 },
				{ key: 'b', id: 't2', payload: null, top: 100, left: 200 },
			]);
		});
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => current() !== null && get('popup').hasAttribute('data-open'));
		const second = get('trigger2');
		fixture.componentInstance.triggers.update((triggers) => triggers.filter((trigger) => trigger.id !== 't1'));
		await settle(fixture, 20);
		pointer('pointerenter', second);
		await until(fixture, () => get('popup').hasAttribute('data-open') && current() !== null);
		await settle(fixture, 20);
		const shown = current()?.querySelector('[data-testid="picture"]');
		fixture.componentInstance.triggers.update((triggers) =>
			triggers.map((trigger) => (trigger.id === 't2' ? { ...trigger, payload: 'later' } : trigger)),
		);
		await until(
			fixture,
			() => current()?.querySelector('[data-testid="picture"]')?.getAttribute('data-payload') === 'later',
		);
		expect(current()?.querySelector('[data-testid="picture"]')).toBe(shown);
		fixture.destroy();
	});

	it('keeps one previous container through quick trigger changes [pc-112]', async () => {
		style.textContent = keyframes('10s');
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		const container = previous();
		activate('trigger3', 'trigger2');
		await until(fixture, () => previous()?.textContent.trim() === 'Content 1');
		expect(previous()).toBe(container);
		expect(document.querySelectorAll('[data-previous]')).toHaveLength(1);
		fixture.destroy();
	});

	it('leaves no inline scale on the card after a trigger switch [pc-97]', async () => {
		style.textContent = keyframes('0.1s');
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		expect(get('popup').style.scale).toBe('');
		await until(fixture, () => previous()?.hasAttribute('data-ending-style') === true);
		expect(get('popup').style.scale).toBe('');
		await until(fixture, () => previous() === null && current()?.textContent.includes('Content 1') === true);
		expect(fixture.componentInstance.changes).not.toContain(false);
		expect(get('popup').style.scale).toBe('');
		fixture.destroy();
	});

	it('throws when it is not inside brnHoverCardContent [pc-48]', async () => {
		const message = 'BrnHoverCard: brnHoverCardViewport must be placed inside an element with brnHoverCardContent.';
		expect(() => {
			TestBed.createComponent(Outside).detectChanges();
		}).toThrow(message);
		expect(() => {
			TestBed.createComponent(Alone).detectChanges();
		}).toThrow('BrnPopover: brnPopoverViewport must be placed inside an element with brnPopover.');
	});

	it('keeps its content and morph history when the open trigger is created again while open', async () => {
		style.textContent = keyframes('0.2s');
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		const container = current();
		fixture.componentInstance.triggers.update((triggers) =>
			triggers.map((trigger) => (trigger.id === 't1' ? { ...trigger, key: 'again' } : trigger)),
		);
		await settle(fixture, 20);
		expect(get('popup').hasAttribute('data-open')).toBe(true);
		expect(current()).toBe(container);
		expect(previous()).toBeNull();
		expect(get('viewport').hasAttribute('data-transitioning')).toBe(false);

		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		expect(previous()?.textContent).toContain('Content 0');
		fixture.destroy();
	});

	it('freezes the content as it was last shown, after it changed in place', async () => {
		style.textContent = keyframes('0.3s');
		const fixture = create();
		await settle(fixture);
		activate('trigger1');
		await until(fixture, () => find('content')?.textContent === 'Content 0');
		fixture.componentInstance.late.set('loaded later');
		await until(fixture, () => find('late')?.textContent === 'loaded later');
		await settle(fixture);

		activate('trigger2', 'trigger1');
		await until(fixture, () => previous() !== null);
		expect(previous()?.querySelector('[data-testid="late"]')?.textContent).toBe('loaded later');
		fixture.destroy();
	});

	describe('positioning', () => {
		async function placed(
			fixture: ComponentFixture<Positioned>,
			left: number,
			width: number,
			by: 'transform' | 'left-top',
		): Promise<void> {
			const positioner = () => get('card').parentElement;
			await until(fixture, () => {
				const style = positioner()?.style;
				const at =
					by === 'left-top'
						? style?.left === `${left}px` && style.top === '36px' && style.transform === ''
						: style?.transform === `translate(${left}px, 36px)` && style.left === '0px' && style.top === '0px';
				return at && positioner()?.offsetWidth === width;
			});
		}

		it('places the card with top and left, centred for the size of its viewport [pc-122]', async () => {
			const fixture = TestBed.createComponent(Positioned);
			fixture.componentInstance.viewport.set(true);
			await settle(fixture, 20);
			await placed(fixture, 176, 120, 'left-top');
			fixture.destroy();
		});

		it('places by a transform without a viewport and by top and left with one, centred again each time [pc-123]', async () => {
			const fixture = TestBed.createComponent(Positioned);
			await settle(fixture, 20);
			await placed(fixture, 210, 52, 'transform');
			fixture.componentInstance.viewport.set(true);
			await settle(fixture);
			await placed(fixture, 176, 120, 'left-top');
			fixture.componentInstance.viewport.set(false);
			await settle(fixture);
			await placed(fixture, 210, 52, 'transform');
			fixture.destroy();
		});
	});
});
