import { ChangeDetectionStrategy, Component, input, inputBinding, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnInitialFocus, BrnPopover, BrnPopoverImports } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="modal()">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<ng-container *brnPopoverPortal>
				@if (withInput()) {
					<div brnPopoverPopup [initialFocus]="initialFocus()" data-testid="popup">
						<input data-testid="first" />
						<input data-testid="second" #second />
						<button brnPopoverClose data-testid="close">Close</button>
					</div>
				} @else {
					<div brnPopoverPopup data-testid="popup"><input data-testid="first" /></div>
				}
			</ng-container>
		</div>
	`,
})
class InitialFocusHost {
	public readonly modal = input.required<boolean>();
	public readonly withInput = signal(true);
	public readonly initialFocus = signal<BrnInitialFocus | undefined>(undefined);
	public readonly popover = viewChild.required(BrnPopover);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal [initialFocus]="second" data-testid="popup">
				<input data-testid="first" />
				<input data-testid="second" #second />
			</div>
		</div>
	`,
})
class ElementHost {}

describe.each(brnChangeDetectionModes)('BrnPopover popup initialFocus (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function open(fixture: ComponentFixture<unknown>): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup') !== null);
		await settle(fixture);
	}

	it('focuses the element of a ref [focus-conformance-7]', async () => {
		const fixture = TestBed.createComponent(ElementHost);
		await settle(fixture);
		await open(fixture);
		expect(document.activeElement).toBe(get('second'));
	});

	describe.each([false, true])('modal: %s', (modal) => {
		async function create(initialFocus?: BrnInitialFocus): Promise<ComponentFixture<InitialFocusHost>> {
			const fixture = TestBed.createComponent(InitialFocusHost, { bindings: [inputBinding('modal', () => modal)] });
			fixture.componentInstance.initialFocus.set(initialFocus);
			await settle(fixture);
			return fixture;
		}

		it.each([
			{ name: 'an element', returns: () => get('second'), focused: 'second' },
			{ name: 'true', returns: () => true, focused: 'first' },
			{ name: 'null', returns: () => null, focused: 'first' },
		])(
			'focuses the right element when a function returns $name [focus-conformance-8]',
			async ({ returns, focused }) => {
				await open(await create(returns));
				expect(document.activeElement).toBe(get(focused));
			},
		);

		it('does not move focus when false [focus-conformance-9]', async () => {
			await open(await create(false));
			expect(get('popup').contains(document.activeElement)).toBe(false);
		});

		it('passes the interaction type to a function, and does nothing when it returns undefined [focus-conformance-10]', async () => {
			const inputs: unknown[] = [];
			const fixture = await create((opened) => {
				inputs.push(opened);
			});
			await open(fixture);
			expect(inputs).toEqual(['mouse']);
			expect(get('popup').contains(document.activeElement)).toBe(false);

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => find('popup') === null);
			get('trigger').focus();
			await userEvent.keyboard('{Enter}');
			await until(fixture, () => find('popup') !== null);
			await settle(fixture);
			expect(inputs).toEqual(['mouse', 'keyboard']);
		});

		it('is not called again when the popup closes [focus-conformance-11]', async () => {
			let calls = 0;
			const fixture = await create(() => {
				calls += 1;
				return true;
			});
			await open(fixture);
			expect(calls).toBe(1);
			await userEvent.click(get('close'));
			await until(fixture, () => find('popup') === null);
			expect(calls).toBe(1);
		});

		it('goes before the initial focus of the behavior, which counts when the popup sets none', async () => {
			const fixture = await create(true);
			fixture.componentInstance.popover().behavior.add({ initialFocus: () => false });
			await open(fixture);
			expect(document.activeElement).toBe(get('first'));

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => find('popup') === null);
			fixture.componentInstance.withInput.set(false);
			await settle(fixture);
			await open(fixture);
			expect(get('popup').contains(document.activeElement)).toBe(false);
		});
	});
});
