import { ChangeDetectionStrategy, Component, ErrorHandler, Injectable, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
	BrnPopover,
	BrnPopoverContent,
	BrnPopoverDescription,
	BrnPopoverImports,
	BrnPopoverPortal,
	BrnPopoverTitle,
	BrnPopoverTrigger,
	injectBrnPopover,
	provideBrnPopoverConfig,
} from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Injectable()
class Greeting {
	public readonly text = 'from the host';
}

let created = 0;

@Component({
	selector: 'brn-test-counted-panel',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="field" />
		<span data-testid="greeting">{{ _greeting.text }}</span>
	`,
})
class CountedPanel {
	protected readonly _greeting = inject(Greeting);
	constructor() {
		created++;
	}
}

@Component({
	selector: 'brn-test-side-reader',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span data-testid="side">{{ _popover.settings.side() }} {{ _popover.settings.align() }}</span>
	`,
})
class SideReader {
	protected readonly _popover = injectBrnPopover();
}

@Component({
	imports: [
		BrnPopoverDescription,
		BrnPopoverTitle,
		BrnPopoverContent,
		BrnPopoverPortal,
		BrnPopoverTrigger,
		BrnPopover,
		CountedPanel,
		SideReader,
	],
	providers: [Greeting, provideBrnPopoverConfig({ side: 'left' })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [keepMounted]="keepMounted()" (openChangeComplete)="completed.push($event)">
			@if (showTrigger()) {
				<button brnPopoverTrigger id="trigger">Open</button>
			}
			<button brnPopoverTrigger id="other">Other</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">
				@if (showTitle()) {
					<h2 brnPopoverTitle>Title</h2>
				}
				<brn-test-side-reader />
				<brn-test-counted-panel />
			</div>
		</div>
	`,
})
class AngularHost {
	public readonly keepMounted = signal(false);
	public readonly showTrigger = signal(true);
	public readonly showTitle = signal(true);
	public readonly completed: boolean[] = [];
}

const get = (selector: string) => document.querySelector<HTMLElement>(selector);
const content = () => get('[data-testid="content"]');

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = document.getElementById(id);
	element?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover in Angular apps (%s)', (_mode, providers) => {
	beforeEach(() => {
		created = 0;
		TestBed.configureTestingModule({
			providers: [...providers, provideBrnPopoverConfig({ side: 'right', align: 'end' })],
		});
	});

	async function create(setup: (host: AngularHost) => void = () => undefined): Promise<ComponentFixture<AngularHost>> {
		const fixture = TestBed.createComponent(AngularHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture;
	}

	it('works with the parts imported in reverse order, and content gets services from where it was declared [ng-10, ng-15]', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		expect(get('[data-testid="greeting"]')?.textContent).toBe('from the host');
	});

	it('the nearest provideBrnPopoverConfig wins, setting by setting [ng-14]', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		expect(get('[data-testid="side"]')?.textContent?.trim()).toBe('left end');
	});

	it('the trigger inside an @if that flips while open: it stays open and focus falls back on close [ng-11]', async () => {
		const fixture = await create();
		document.getElementById('other')?.focus();
		await press(fixture, 'trigger');
		fixture.componentInstance.showTrigger.set(false);
		await settle(fixture);
		expect(content()).not.toBeNull();
		content()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settle(fixture);
		expect(content()).toBeNull();
		expect(document.activeElement?.id).toBe('other');
	});

	it('a Title inside an @if registers and unregisters, and aria-labelledby follows [ng-12]', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		const title = get('[brnPopoverTitle]');
		expect(content()?.getAttribute('aria-labelledby')).toBe(title?.id);
		fixture.componentInstance.showTitle.set(false);
		await settle(fixture);
		expect(content()?.getAttribute('aria-labelledby')).not.toBe(title?.id);
	});

	it('without keepMounted, the content is created again on every reopen [ngp-27]', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		await press(fixture, 'trigger');
		await press(fixture, 'trigger');
		expect(created).toBe(2);
	});

	it('with keepMounted, the content instance and its DOM state survive close and reopen [ngp-28-29]', async () => {
		const fixture = await create((host) => host.keepMounted.set(true));
		await press(fixture, 'trigger');
		const field = get('[data-testid="field"]');
		if (field instanceof HTMLInputElement) field.value = 'typed';
		await press(fixture, 'trigger');
		await press(fixture, 'trigger');
		expect(created).toBe(1);
		const again = get('[data-testid="field"]');
		expect(again).toBe(field);
		expect(again instanceof HTMLInputElement ? again.value : null).toBe('typed');
	});

	it('no output fires after destroy, even mid-close [ng-4, old-pop-21]', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		const before = fixture.componentInstance.completed.length;
		content()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		const host = fixture.componentInstance;
		fixture.destroy();
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(host.completed.length).toBe(before);
	});
});

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger id="two-roots">Open</button>
			<ng-template brnPopoverPortal>
				<div brnPopoverContent>One</div>
				<div>Two</div>
			</ng-template>
		</div>
	`,
})
class TwoRootsHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger id="static-container">Open</button>
			<div brnPopoverContent *brnPopoverPortal container="#host">Content</div>
		</div>
	`,
})
class StaticPortalAttributeHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover defaultOpen>
			<button brnPopoverTrigger>Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="default-content">
				<h2 brnPopoverTitle>Hello</h2>
			</div>
		</div>
	`,
})
class DefaultTitleHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<div brnPopover [keepMounted]="true">
				<button brnPopoverTrigger id="kept">Open</button>
				<div brnPopoverContent *brnPopoverPortal data-testid="kept-content">Kept</div>
			</div>
		}
	`,
})
class KeptHost {
	public readonly shown = signal(true);
}

describe.each(brnChangeDetectionModes)('BrnPopover portal and lifecycle (%s)', (_mode, providers) => {
	it('more than one top-level element in the portal template throws in dev mode [ng-9]', async () => {
		const errors: unknown[] = [];
		TestBed.configureTestingModule({
			providers: [
				...providers,
				{ provide: ErrorHandler, useValue: { handleError: (error: unknown) => errors.push(error) } },
			],
			rethrowApplicationErrors: false,
		});
		const fixture = TestBed.createComponent(TwoRootsHost);
		await settle(fixture);
		await press(fixture, 'two-roots');
		expect(String(errors[0])).toContain('the *brnPopoverPortal template must have one top-level element');
	});

	it('a portal input written as a static attribute next to *brnPopoverPortal throws in dev mode [ng-8]', async () => {
		const errors: unknown[] = [];
		TestBed.configureTestingModule({
			providers: [
				...providers,
				{ provide: ErrorHandler, useValue: { handleError: (error: unknown) => errors.push(error) } },
			],
			rethrowApplicationErrors: false,
		});
		const fixture = TestBed.createComponent(StaticPortalAttributeHost);
		await settle(fixture);
		await press(fixture, 'static-container');
		expect(String(errors[0])).toContain(
			'BrnPopover: container="#host" landed on the content, not on *brnPopoverPortal. ' +
				'The portal reads its inputs only from its own microsyntax. ' +
				'Fix: write `*brnPopoverPortal="let ctx; container: \'#host\'"`.',
		);
	});

	it('defaultOpen with a Title that injects the popover renders without NG0200 [ng-5]', async () => {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(DefaultTitleHost);
		await settle(fixture);
		const popup = get('[data-testid="default-content"]');
		expect(popup?.getAttribute('aria-labelledby')).toBe(get('[brnPopoverTitle]')?.id);
	});

	it.each([false, true])(
		'destroying the popover removes the kept view, mid-close: %s [ngp-33-34]',
		async (midClose) => {
			TestBed.configureTestingModule({ providers });
			const fixture = TestBed.createComponent(KeptHost);
			await settle(fixture);
			await press(fixture, 'kept');
			const popup = get('[data-testid="kept-content"]');
			popup?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
			if (!midClose) await settle(fixture);
			expect(popup?.isConnected).toBe(true);
			fixture.componentInstance.shown.set(false);
			await settle(fixture);
			expect(popup?.isConnected).toBe(false);
		},
	);
});
