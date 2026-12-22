import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type BrnFinalFocus, BrnPopoverImports } from '../index';
import { find, get, settle, tapWithTouch, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({ selector: '[brnTestAutoFocus]', host: { '[autofocus]': 'true' } })
class AutoFocus {}

@Component({
	imports: [BrnPopoverImports, AutoFocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="outside-before" />
		<div
			brnPopover
			[modal]="modal()"
			[open]="open()"
			(openChange)="open.set($event)"
			[keepMounted]="keepMounted()"
			[finalFocus]="finalFocus()"
		>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<input data-testid="inside-1" />
				@if (autoFocus()) {
					<input data-testid="auto" brnTestAutoFocus />
				} @else {
					<input data-testid="inside-2" />
				}
				<button brnPopoverClose data-testid="close">Close</button>
			</div>
		</div>
		<input data-testid="outside-target" />
	`,
})
class FocusPropsHost {
	public readonly modal = signal(false);
	public readonly open = signal(false);
	public readonly keepMounted = signal(false);
	public readonly autoFocus = signal(false);
	public readonly finalFocus = signal<BrnFinalFocus>(true);
}

function hiddenFromAssistiveTechnology(element: Element): boolean {
	return element.closest('[hidden], [inert], [aria-hidden="true"]') !== null;
}

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

describe.each(brnChangeDetectionModes)('BrnPopover focus props (%s)', (_mode, providers) => {
	describe.each([false, true])('modal: %s', (modal) => {
		let fixture: ComponentFixture<FocusPropsHost>;
		let host: FocusPropsHost;

		beforeEach(async () => {
			TestBed.configureTestingModule({ providers });
			fixture = TestBed.createComponent(FocusPropsHost);
			host = fixture.componentInstance;
			host.modal.set(modal);
			await settle(fixture);
		});

		afterEach(() => {
			fixture.destroy();
		});

		const focused = (id: string) => until(fixture, () => document.activeElement === find(id));

		async function open(): Promise<void> {
			await userEvent.click(get('trigger'));
			await until(fixture, () => find('popup') !== null && !hiddenFromAssistiveTechnology(get('popup')));
		}

		async function closeWithPointer(): Promise<void> {
			await userEvent.click(get('close'));
			await settle(fixture);
		}

		describe('prop: initialFocus', () => {
			it('focuses an element with autoFocus by default [focus-conformance-4]', async () => {
				host.autoFocus.set(true);
				await open();

				await focused('auto');
			});

			it('focuses the popup instead of its first input when a tap opens it [focus-conformance-6]', async () => {
				tapWithTouch(get('trigger'));

				await until(fixture, () => find('popup') !== null && document.activeElement === get('popup'));
				expect(document.activeElement).not.toBe(get('inside-1'));
			});
		});

		describe('prop: finalFocus', () => {
			it('uses the latest finalFocus target without moving focus while open [focus-conformance-12]', async () => {
				host.finalFocus.set(() => get('outside-before'));
				await open();
				get('inside-1').focus();

				host.finalFocus.set(get('outside-target'));
				await settle(fixture);
				expect(document.activeElement).toBe(get('inside-1'));

				await closeWithPointer();
				await focused('outside-target');
			});

			it('clears the keyboard close type before a programmatic close in the next keepMounted session [focus-conformance-13]', async () => {
				const finalFocus = vi.fn((_reason: string, _closeType: string) => true);
				host.finalFocus.set(finalFocus);
				host.keepMounted.set(true);
				await open();
				const popup = get('popup');
				get('inside-1').focus();

				await userEvent.keyboard('{Escape}');
				await focused('trigger');
				expect(finalFocus).toHaveBeenLastCalledWith('escape-key', 'keyboard');
				expect(get('popup')).toBe(popup);
				expect(hiddenFromAssistiveTechnology(popup)).toBe(true);
				finalFocus.mockClear();

				host.open.set(true);
				await until(fixture, () => !hiddenFromAssistiveTechnology(popup));
				get('inside-1').focus();
				expect(document.activeElement).toBe(get('inside-1'));
				host.open.set(false);

				await focused('trigger');
				expect(finalFocus).toHaveBeenLastCalledWith('none', '');
				expect(finalFocus).not.toHaveBeenCalledWith(expect.anything(), 'keyboard');
				expect(get('popup')).toBe(popup);
				expect(hiddenFromAssistiveTechnology(popup)).toBe(true);
			});

			it('focuses the element of a ref [focus-conformance-15]', async () => {
				host.finalFocus.set(get('outside-target'));
				await open();

				await closeWithPointer();

				await focused('outside-target');
			});

			it.each([
				{ name: 'an element', returns: () => get('outside-target'), target: 'outside-target' },
				{ name: 'true', returns: () => true, target: 'trigger' },
				{ name: 'null', returns: () => null, target: 'trigger' },
			])(
				'focuses the right element when a function returns $name [focus-conformance-16]',
				async ({ returns, target }) => {
					const finalFocus = vi.fn(returns);
					host.finalFocus.set(finalFocus);
					await open();

					await closeWithPointer();

					await focused(target);
					expect(finalFocus).toHaveBeenCalledTimes(1);
				},
			);

			it.each([
				{ name: 'false', result: false },
				{ name: 'undefined', result: undefined },
			])('does not move focus when a function returns $name [focus-conformance-18]', async ({ result }) => {
				host.finalFocus.set(() => result);
				await open();
				get('inside-1').focus();

				await closeWithPointer();
				await until(fixture, () => find('popup') === null);
				await frame();

				expect(document.activeElement).not.toBe(get('trigger'));
			});

			it('calls a function while the refs inside the popup are still set [focus-conformance-19]', async () => {
				host.finalFocus.set(() => (find('inside-2')?.isConnected === true ? get('outside-target') : true));
				await open();

				await closeWithPointer();

				await focused('outside-target');
			});

			it('does not move focus when `false` [focus-conformance-22]', async () => {
				host.finalFocus.set(false);
				await open();
				await until(fixture, () => get('popup').contains(document.activeElement));

				await closeWithPointer();
				await until(fixture, () => find('popup') === null);
				await frame();

				expect(document.activeElement).toBe(document.body);
			});
		});
	});
});
