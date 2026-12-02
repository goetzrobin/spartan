import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (others()) {
			<input data-testid="outside" />
		}
		<div brnPopover [keepMounted]="keepMounted()" [modal]="modal()">
			<button brnPopoverTrigger data-testid="trigger" openOnHover [delay]="0" [closeDelay]="0">Open</button>
			<span brnPopoverTrigger data-testid="custom-trigger" [disabled]="disabled()">Custom</span>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">
				<input data-testid="first" />
				<button data-testid="last">Last</button>
			</div>
		</div>
	`,
})
class FocusHost {
	public readonly keepMounted = signal(false);
	public readonly modal = signal<boolean | 'trap-focus'>(false);
	public readonly others = signal(true);
	public readonly disabled = signal(false);
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const focused = () => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName ?? '';
const expanded = () => get('trigger').getAttribute('aria-expanded') === 'true';

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const element = get(id);
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover focus, more cases (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function create(setup: (host: FocusHost) => void = () => undefined): Promise<ComponentFixture<FocusHost>> {
		const fixture = TestBed.createComponent(FocusHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture;
	}

	it('focuses the trigger after a close that keeps the popup mounted [root-23]', async () => {
		const fixture = await create((host) => host.keepMounted.set(true));
		await press(fixture, 'trigger');
		expect(focused()).toBe('first');
		get('first').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settle(fixture);
		expect(expanded()).toBe(false);
		expect(get('content').isConnected).toBe(true);
		expect(focused()).toBe('trigger');
	});

	it('moves focus into a kept popup again when it reopens after a tab-out close [root-24]', async () => {
		const fixture = await create((host) => host.keepMounted.set(true));
		await press(fixture, 'trigger');
		get('last').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(expanded()).toBe(false);
		await press(fixture, 'trigger');
		expect(expanded()).toBe(true);
		expect(focused()).toBe('first');
	});

	it('traps focus again when a kept-mounted modal popover reopens [ngp-30]', async () => {
		const fixture = await create((host) => {
			host.keepMounted.set(true);
			host.modal.set('trap-focus');
		});
		for (let round = 0; round < 2; round++) {
			await press(fixture, 'trigger');
			get('last').focus();
			await userEvent.keyboard('{Tab}');
			await settle(fixture);
			expect(focused()).toBe('first');
			get('first').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
			await settle(fixture);
		}
	});

	it('does not move focus when opened and closed by hover [root-26]', async () => {
		const fixture = await create();
		get('outside').focus();
		get('trigger').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
		await settle(fixture);
		expect(expanded()).toBe(true);
		expect(focused()).toBe('outside');
		get('trigger').dispatchEvent(
			new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: get('outside') }),
		);
		document.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 2000, clientY: 2000 }));
		await settle(fixture);
		expect(expanded()).toBe(false);
		expect(focused()).toBe('outside');
	});

	it('an outside press on a field closes the popup and leaves focus on that field', async () => {
		const fixture = await create();
		await press(fixture, 'trigger');
		const outside = get('outside');
		outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		outside.focus();
		outside.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
		expect(expanded()).toBe(false);
		expect(focused()).toBe('outside');
	});

	it.each([false, true])(
		'with nothing else to tab to, Tab out ends closed on the trigger, shift %s [root-44, root-45]',
		async (shift) => {
			const fixture = await create((host) => host.others.set(false));
			await press(fixture, 'trigger');
			get(shift ? 'first' : 'last').focus();
			await userEvent.keyboard(shift ? '{Shift>}{Tab}{/Shift}' : '{Tab}');
			await settle(fixture);
			if (shift) {
				expect(focused()).toBe('trigger');
				await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
				await settle(fixture);
			}
			expect(expanded()).toBe(false);
			expect(['trigger', 'custom-trigger', 'BODY']).toContain(focused());
		},
	);

	it('a disabled custom trigger gets aria-disabled, is not tabbable, and a click does not open [trigger-3, trigger-4]', async () => {
		const fixture = await create((host) => host.disabled.set(true));
		const custom = get('custom-trigger');
		expect(custom.getAttribute('aria-disabled')).toBe('true');
		expect(custom.hasAttribute('data-disabled')).toBe(true);
		expect(custom.tabIndex).toBe(-1);
		await press(fixture, 'custom-trigger');
		expect(document.querySelector('[data-testid="content"]')).toBeNull();
	});
});
