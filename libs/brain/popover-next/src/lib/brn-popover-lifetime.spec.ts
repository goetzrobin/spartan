import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails, BrnPopoverContainer } from '../index';
import { BrnPopover, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import type { BrnOwnerRemoved } from './model/brn-popover-model';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button id="before">Before</button>
		<div id="box-a"></div>
		<div id="box-b"></div>
		<div brnPopover [triggerRemoved]="triggerRemoved()" (openChangeDetails)="changes.push($event)">
			@if (showTrigger()) {
				<button brnPopoverTrigger id="trigger">Open</button>
			}
			<div brnPopoverContent *brnPopoverPortal="let ctx; container: container()" data-testid="content">
				<button id="inside">Inside</button>
			</div>
		</div>
	`,
})
class LifetimeHost {
	public readonly showTrigger = signal(true);
	public readonly triggerRemoved = signal<BrnOwnerRemoved | undefined>(undefined);
	public readonly container = signal<BrnPopoverContainer>(null);
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button id="page">Page</button>
		<div brnPopover #outer="brnPopover" [finalFocus]="false">
			<button brnPopoverTrigger id="outer-trigger">Outer</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="outer">
				<button id="opener" (click)="inner.api.open()">Open inner</button>
			</div>
		</div>
		<div brnPopover #inner="brnPopover" [modal]="false">
			<div brnPopoverContent *brnPopoverPortal data-testid="inner">
				<button id="inner-button">Inner</button>
			</div>
		</div>
	`,
})
class OpenerHost {
	public readonly outer = viewChild.required<BrnPopover>('outer');
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p id="blank">Text</p>
		<div brnPopover>
			<button brnPopoverTrigger id="outer-trigger">Outer</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="outer">
				<div brnPopover>
					<button brnPopoverTrigger id="nested-trigger">Nested</button>
					<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="nested">
						<button id="nested-button">Nested button</button>
					</div>
				</div>
			</div>
		</div>
	`,
})
class NestedHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="open()" (openChange)="open.set($event); changes.push($event)">
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="content">Popup</div>
		</div>
	`,
})
class ControlledHost {
	public readonly open = signal(false);
	public readonly changes: boolean[] = [];
}

const byId = (id: string) => document.getElementById(id);
const content = (name = 'content') => document.querySelector<HTMLElement>(`[data-testid="${name}"]`);

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const target = byId(id);
	target?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, pointerType: 'mouse' }));
	target?.focus();
	target?.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
	await settle(fixture);
}

async function escape(fixture: ComponentFixture<unknown>, from: Element | null): Promise<void> {
	(from ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover lifetime and placement inputs (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function create(setup: (host: LifetimeHost) => void = () => undefined) {
		const fixture = TestBed.createComponent(LifetimeHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture;
	}

	describe('triggerRemoved', () => {
		it('keeps the popover open by default when its trigger is removed', async () => {
			const fixture = await create();
			await press(fixture, 'trigger');
			fixture.componentInstance.showTrigger.set(false);
			await settle(fixture);
			expect(content()).not.toBeNull();
		});

		it("closes it with the reason none when set to 'close'", async () => {
			const fixture = await create((host) => host.triggerRemoved.set('close'));
			await press(fixture, 'trigger');
			fixture.componentInstance.showTrigger.set(false);
			await settle(fixture);
			expect(content()).toBeNull();
			expect(fixture.componentInstance.changes.map((change) => [change.open, change.reason])).toEqual([
				[true, 'trigger-press'],
				[false, 'none'],
			]);
		});
	});

	describe('portal container', () => {
		it('moves the content to the end of <body> without a container', async () => {
			const fixture = await create();
			await press(fixture, 'trigger');
			expect(content()?.parentElement?.parentElement).toBe(document.body);
		});

		it('the container can change between opens, as an element or a selector [ngp-40]', async () => {
			const fixture = await create((host) => host.container.set(byId('box-a')));
			await press(fixture, 'trigger');
			expect(content()?.parentElement?.parentElement?.id).toBe('box-a');
			await press(fixture, 'trigger');
			expect(content()).toBeNull();
			fixture.componentInstance.container.set('#box-b');
			await settle(fixture);
			await press(fixture, 'trigger');
			expect(content()?.parentElement?.parentElement?.id).toBe('box-b');
		});

		it('falls back to <body> when the selector matches nothing', async () => {
			const fixture = await create((host) => host.container.set('#missing'));
			await press(fixture, 'trigger');
			expect(content()?.parentElement?.parentElement).toBe(document.body);
		});

		it('a press inside the content in a container still counts as inside', async () => {
			const fixture = await create((host) => host.container.set(byId('box-a')));
			await press(fixture, 'trigger');
			await press(fixture, 'inside');
			expect(content()).not.toBeNull();
			await press(fixture, 'before');
			expect(content()).toBeNull();
		});
	});

	it('the consumer opens it and Escape closes it in the same tick: one result, no error [ng-3]', async () => {
		const fixture = TestBed.createComponent(ControlledHost);
		await settle(fixture);
		fixture.componentInstance.open.set(true);
		fixture.detectChanges();
		document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settle(fixture);
		expect(fixture.componentInstance.changes).toEqual([false]);
		expect(fixture.componentInstance.open()).toBe(false);
		expect(content()).toBeNull();
		expect(byId('trigger')?.getAttribute('aria-expanded')).toBe('false');
	});

	describe('focus when the opener is gone', () => {
		it('an outside press closes the nested pair while focus is inside: focus goes to the outer trigger', async () => {
			const fixture = TestBed.createComponent(NestedHost);
			await settle(fixture);
			await press(fixture, 'outer-trigger');
			await press(fixture, 'nested-trigger');
			byId('nested-button')?.focus();
			await settle(fixture);
			await press(fixture, 'blank');
			expect([content('outer'), content('nested')]).toEqual([null, null]);
			expect(document.activeElement?.id).toBe('outer-trigger');
		});

		it('goes back along the openers to the outer trigger once the opener has been removed [ngp-16]', async () => {
			const fixture = TestBed.createComponent(OpenerHost);
			await settle(fixture);
			await press(fixture, 'outer-trigger');
			await press(fixture, 'opener');
			expect(content('inner')).not.toBeNull();
			byId('inner-button')?.focus();
			fixture.componentInstance.outer().api.close();
			await settle(fixture);
			expect(content('outer')).toBeNull();
			expect(document.activeElement?.id).toBe('inner-button');
			await escape(fixture, byId('inner-button'));
			expect(content('inner')).toBeNull();
			expect(document.activeElement?.id).toBe('outer-trigger');
		});
	});
});
