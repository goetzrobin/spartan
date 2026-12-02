import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { createBrnPopoverHandle } from './brn-popover-handle';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

interface Row {
	readonly name: string;
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnPopoverTrigger [handle]="editor" [payload]="ada" id="ada">Ada</button>
		<button brnPopoverTrigger [handle]="editor" [payload]="grace" id="grace">Grace</button>
		<div brnPopover [handle]="editor" [open]="open()" [triggerId]="triggerId()">
			<div brnPopoverContent *brnPopoverPortal="let ctx; handle: editor" data-testid="content">
				<span data-testid="name">{{ ctx.payload?.name ?? 'none' }}</span>
			</div>
		</div>
	`,
})
class PayloadHost {
	public readonly editor = createBrnPopoverHandle<Row>();
	public readonly ada: Row = { name: 'Ada' };
	public readonly grace: Row = { name: 'Grace' };
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly triggerId = signal<string | null | undefined>(undefined);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnPopoverTrigger [handle]="editor" [payload]="ada" id="ada">Ada</button>
		<button brnPopoverTrigger [handle]="editor" [payload]="grace" id="grace">Grace</button>
		<div brnPopover [handle]="editor" defaultOpen defaultTriggerId="grace">
			<div brnPopoverContent *brnPopoverPortal="let ctx; handle: editor" data-testid="content">
				<span data-testid="name">{{ ctx.payload?.name ?? 'none' }}</span>
			</div>
		</div>
	`,
})
class DefaultTriggerHost {
	public readonly editor = createBrnPopoverHandle<Row>();
	public readonly ada: Row = { name: 'Ada' };
	public readonly grace: Row = { name: 'Grace' };
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger [payload]="'inside'" id="inside">Open</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="content">
				<span data-testid="name">{{ ctx.payload ?? 'none' }}</span>
			</div>
		</div>
	`,
})
class NoHandleHost {}

const text = (id: string) => document.querySelector(`[data-testid="${id}"]`)?.textContent?.trim() ?? null;
const expanded = (id: string) => document.getElementById(id)?.getAttribute('aria-expanded') === 'true';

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

describe.each(brnChangeDetectionModes)('BrnPopover payload (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function create(setup: (host: PayloadHost) => void = () => undefined): Promise<ComponentFixture<PayloadHost>> {
		const fixture = TestBed.createComponent(PayloadHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture;
	}

	it('the active trigger payload reaches the content, and switching triggers changes it [detached-conformance-2]', async () => {
		const fixture = await create();
		await press(fixture, 'ada');
		expect(text('name')).toBe('Ada');
		expect(fixture.componentInstance.editor.payload()).toBe(fixture.componentInstance.ada);
		await press(fixture, 'grace');
		expect(text('name')).toBe('Grace');
		expect(expanded('grace')).toBe(true);
	});

	it('handle.open(id) opens with that trigger payload, handle.close() closes and keeps the last payload [detached-conformance-11]', async () => {
		const fixture = await create();
		const { editor } = fixture.componentInstance;
		editor.open('grace');
		await settle(fixture);
		expect(text('name')).toBe('Grace');
		editor.close();
		await settle(fixture);
		expect(editor.isOpen()).toBe(false);
		expect(editor.payload()).toBe(fixture.componentInstance.grace);
	});

	it('defaultTriggerId opens with that trigger payload [detached-conformance-7]', async () => {
		const fixture = TestBed.createComponent(DefaultTriggerHost);
		await settle(fixture);
		expect(text('name')).toBe('Grace');
		expect(expanded('grace')).toBe(true);
		await press(fixture, 'grace');
		expect(expanded('grace')).toBe(false);
	});

	it('a controlled triggerId marks that trigger active and moves the open popup [detached-conformance-6]', async () => {
		const fixture = await create((host) => {
			host.open.set(true);
			host.triggerId.set('ada');
		});
		expect(expanded('ada')).toBe(true);
		expect(text('name')).toBe('Ada');
		fixture.componentInstance.triggerId.set('grace');
		await settle(fixture);
		expect(expanded('grace')).toBe(true);
		expect(expanded('ada')).toBe(false);
		expect(text('name')).toBe('Grace');
	});

	it('without a handle on the portal, the context payload is null', async () => {
		const fixture = TestBed.createComponent(NoHandleHost);
		await settle(fixture);
		await press(fixture, 'inside');
		expect(text('name')).toBe('none');
	});
});
