import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { createBrnPopoverHandle } from './brn-popover-handle';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: flex; gap: 40px; padding: 40px">
			@if (first()) {
				<button brnPopoverTrigger [handle]="handle" id="t1">One</button>
			}
			<button brnPopoverTrigger [handle]="handle" id="t2">Two</button>
			@if (late()) {
				<button brnPopoverTrigger [handle]="handle" id="t3">Three</button>
			}
		</div>
		@if (popover()) {
			<div brnPopover [handle]="handle" (openChangeDetails)="details.push($event)">
				<div brnPopoverContent *brnPopoverPortal data-testid="content" style="width: 100px">
					<button data-testid="inside">Inside</button>
				</div>
			</div>
		}
	`,
})
class HandleHost {
	public readonly handle = createBrnPopoverHandle();
	public readonly first = signal(true);
	public readonly late = signal(false);
	public readonly popover = signal(true);
	public readonly details: BrnPopoverChangeDetails[] = [];
}

function byId(id: string): HTMLElement {
	const element = document.getElementById(id) ?? document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element "${id}"`);
	return element;
}

const expanded = (id: string) => byId(id).getAttribute('aria-expanded') === 'true';
const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = byId(id);
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover handle and detached triggers (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function create(setup: (host: HandleHost) => void = () => undefined): Promise<ComponentFixture<HandleHost>> {
		const fixture = TestBed.createComponent(HandleHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture;
	}

	it.each(['t1', 't2'])(
		'a trigger outside the popover opens it, and only %s is active [detached-conformance-1]',
		async (id) => {
			const fixture = await create();
			await press(fixture, id);
			expect(content()).not.toBeNull();
			expect(expanded('t1')).toBe(id === 't1');
			expect(expanded('t2')).toBe(id === 't2');
			await press(fixture, id);
			expect(expanded(id)).toBe(false);
		},
	);

	it('opens and closes by code, and reports open state and active trigger [detached-conformance-8]', async () => {
		const fixture = await create();
		const { handle } = fixture.componentInstance;
		handle.open('t2');
		await settle(fixture);
		expect(handle.isOpen()).toBe(true);
		expect(handle.triggerId()).toBe('t2');
		expect(expanded('t2')).toBe(true);
		handle.close();
		await settle(fixture);
		expect(handle.isOpen()).toBe(false);
		expect(handle.triggerId()).toBeNull();
	});

	it('opens by code without a trigger, with or without a payload, and marks no trigger', async () => {
		const fixture = await create();
		const { handle } = fixture.componentInstance;
		handle.openWithPayload('given');
		await settle(fixture);
		expect(handle.isOpen()).toBe(true);
		expect(handle.triggerId()).toBeNull();
		expect(handle.payload()).toBe('given');
		expect(expanded('t1')).toBe(false);
		expect(expanded('t2')).toBe(false);
		handle.close();
		await settle(fixture);
		handle.open(null);
		await settle(fixture);
		expect(handle.isOpen()).toBe(true);
		expect(handle.payload()).toBeNull();
		handle.close();
		await settle(fixture);
		await press(fixture, 't1');
		expect(handle.triggerId()).toBe('t1');
		expect(expanded('t1')).toBe(true);
	});

	it('throws when opened with an id no trigger uses [detached-conformance-12, ng-20]', async () => {
		const fixture = await create();
		expect(() => fixture.componentInstance.handle.open('nope')).toThrow('BrnPopover: no trigger uses the id "nope".');
		await settle(fixture);
		expect(fixture.componentInstance.handle.isOpen()).toBe(false);
		expect(content()).toBeNull();
		expect(expanded('t1')).toBe(false);
		expect(expanded('t2')).toBe(false);
	});

	it('does nothing and warns with no popover attached, then follows a new popover [detached-conformance-14]', async () => {
		const fixture = await create((host) => host.popover.set(false));
		const { handle } = fixture.componentInstance;
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		handle.open('t1');
		handle.close();
		await settle(fixture);
		expect(warn).toHaveBeenCalledWith(
			'BrnPopover: handle.open() was called while no popover uses this handle. ' +
				'The call does nothing until a popover takes the handle. ' +
				'Fix: give the handle to a popover with `[handle]` before calling `open()`.',
		);
		expect(warn).toHaveBeenCalledWith(
			'BrnPopover: handle.close() was called while no popover uses this handle. ' +
				'The call does nothing until a popover takes the handle. ' +
				'Fix: give the handle to a popover with `[handle]` before calling `close()`.',
		);
		expect(handle.isOpen()).toBe(false);
		warn.mockRestore();
		fixture.componentInstance.popover.set(true);
		await settle(fixture);
		handle.open('t1');
		await settle(fixture);
		expect(expanded('t1')).toBe(true);
		fixture.componentInstance.popover.set(false);
		await settle(fixture);
		expect(handle.isOpen()).toBe(false);
		expect(expanded('t1')).toBe(false);
		const again = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		handle.close();
		expect(again).toHaveBeenCalledWith(
			'BrnPopover: handle.close() was called while no popover uses this handle. ' +
				'The call does nothing until a popover takes the handle. ' +
				'Fix: give the handle to a popover with `[handle]` before calling `close()`.',
		);
		again.mockRestore();
		fixture.componentInstance.popover.set(true);
		await settle(fixture);
		expect(handle.isOpen()).toBe(false);
		expect(handle.triggerId()).toBeNull();
		expect(handle.payload()).toBeNull();
		expect(content()).toBeNull();
		handle.open('t2');
		await settle(fixture);
		expect(expanded('t2')).toBe(true);
		expect(content()).not.toBeNull();
	});

	it('a trigger declared after the popover registers [detached-conformance-15]', async () => {
		const fixture = await create();
		fixture.componentInstance.late.set(true);
		await settle(fixture);
		await press(fixture, 't3');
		expect(expanded('t3')).toBe(true);
		expect(content()).not.toBeNull();
	});

	it('stays on its trigger when another trigger is removed [detached-24]', async () => {
		const fixture = await create();
		await press(fixture, 't2');
		const offset = () => (content()?.getBoundingClientRect().left ?? 0) - byId('t2').getBoundingClientRect().left;
		const before = offset();
		fixture.componentInstance.first.set(false);
		await settle(fixture);
		expect(byId('t2').getBoundingClientRect().left).not.toBe(0);
		expect(Math.abs(offset() - before)).toBeLessThan(1);
		expect(expanded('t2')).toBe(true);
	});

	it('focus guards sit around the active detached trigger, and the close reports it [detached-23]', async () => {
		const fixture = await create();
		await press(fixture, 't2');
		expect(document.activeElement?.getAttribute('data-testid')).toBe('inside');
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		await settle(fixture);
		expect(document.activeElement?.id).toBe('t2');
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(document.activeElement?.getAttribute('data-testid')).toBe('inside');
		byId('t2').focus();
		byId('t2').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settle(fixture);
		expect(fixture.componentInstance.details.at(-1)).toMatchObject({ open: false, trigger: 't2' });
	});
});
