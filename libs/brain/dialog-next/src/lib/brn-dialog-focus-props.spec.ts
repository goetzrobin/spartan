import { ChangeDetectionStrategy, Component, Directive, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFinalFocus } from '@spartan-ng/brain/popover-next';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { fire } from './brn-dialog-dismiss-testing.test';
import { brnDialogChangeDetectionModes, find, frame, get, settle, wait } from './brn-dialog-testing';

type Content = 'inputs' | 'autofocus' | 'removable' | 'nothing';

@Directive({ selector: '[brnTestAutoFocus]', host: { '[autofocus]': 'true' } })
class AutoFocus {}

@Component({
	imports: [BrnDialogImports, AutoFocus],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="outside-before" />
		<div
			brnDialog
			[open]="open()"
			(openChange)="open.set($event)"
			[keepMounted]="keepMounted()"
			[finalFocus]="finalFocus()"
		>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="popup" style="position: fixed; top: 100px; left: 100px">
				@switch (content()) {
					@case ('inputs') {
						<input data-testid="inside-1" />
						<input data-testid="inside-2" />
					}
					@case ('autofocus') {
						<input data-testid="inside-1" />
						<input data-testid="auto" brnTestAutoFocus />
					}
					@case ('removable') {
						@if (removable()) {
							<button data-testid="remove" (click)="removable.set(false)">Remove</button>
						}
					}
					@case ('nothing') {
						Content
					}
				}
				@if (content() !== 'nothing') {
					<button brnDialogClose data-testid="close">Close</button>
				}
			</div>
		</div>
		<input data-testid="outside-target" />
	`,
})
class FocusPropsHost {
	public readonly open = signal(false);
	public readonly keepMounted = signal(false);
	public readonly content = signal<Content>('inputs');
	public readonly removable = signal(true);
	public readonly finalFocus = signal<BrnFinalFocus>(true);
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await wait(25);
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

function hiddenFromAssistiveTechnology(element: Element): boolean {
	return element.closest('[hidden], [inert], [aria-hidden="true"]') !== null;
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog focus props (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<FocusPropsHost>;
	let host: FocusPropsHost;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(FocusPropsHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function open(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup') !== null && !get('popup').hidden);
	}

	async function closeWithPointer(): Promise<void> {
		await userEvent.click(get('close'));
		await settle(fixture);
	}

	it('focuses the popup and keeps focus on it on Tab when it has nothing tabbable [dlg-212]', async () => {
		host.content.set('nothing');
		await open();
		const popup = get('popup');
		await until(fixture, () => document.activeElement === popup);

		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(popup);
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		expect(document.activeElement).toBe(popup);
	});

	describe('prop: initialFocus', () => {
		it('focuses an element with autoFocus by default [dlg-221]', async () => {
			host.content.set('autofocus');
			await open();

			await until(fixture, () => document.activeElement === get('auto'));
		});

		it('focuses the popup instead of its first input when a tap opens it [dlg-223]', async () => {
			const trigger = get('trigger');
			fire(trigger, 'pointerdown', { pointerType: 'touch' });
			trigger.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true }));
			fire(trigger, 'pointerup', { pointerType: 'touch' });
			trigger.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true }));
			fire(trigger, 'mousedown');
			fire(trigger, 'mouseup');
			fire(trigger, 'click', { detail: 1 });

			await until(fixture, () => find('popup') !== null && document.activeElement === get('popup'));
			expect(document.activeElement).not.toBe(get('inside-1'));
		});
	});

	describe('prop: finalFocus', () => {
		it('uses the latest finalFocus target without moving focus while open [dlg-224]', async () => {
			host.finalFocus.set(() => get('outside-before'));
			await open();
			const inside = get('inside-1');
			inside.focus();
			expect(document.activeElement).toBe(inside);

			host.finalFocus.set(get('outside-target'));
			await settle(fixture);
			expect(document.activeElement).toBe(inside);

			await closeWithPointer();
			await until(fixture, () => document.activeElement === get('outside-target'));
		});

		it('clears the keyboard close type before a programmatic close in the next keepMounted session [dlg-225]', async () => {
			const finalFocus = vi.fn((_reason: string, _closeType: string) => true);
			host.finalFocus.set(finalFocus);
			host.keepMounted.set(true);
			await open();
			const popup = get('popup');
			get('inside-1').focus();

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => document.activeElement === get('trigger'));
			expect(finalFocus).toHaveBeenLastCalledWith('escape-key', 'keyboard');
			expect(get('popup')).toBe(popup);
			expect(hiddenFromAssistiveTechnology(popup)).toBe(true);
			finalFocus.mockClear();

			host.open.set(true);
			await until(fixture, () => !hiddenFromAssistiveTechnology(popup));
			get('inside-1').focus();
			expect(document.activeElement).toBe(get('inside-1'));
			host.open.set(false);

			await until(fixture, () => document.activeElement === get('trigger'));
			expect(finalFocus).toHaveBeenLastCalledWith('none', '');
			expect(finalFocus).not.toHaveBeenCalledWith('escape-key', expect.anything());
			expect(finalFocus).not.toHaveBeenCalledWith(expect.anything(), 'keyboard');
			expect(get('popup')).toBe(popup);
			expect(hiddenFromAssistiveTechnology(popup)).toBe(true);
		});

		it.each([
			{ name: 'false', result: false },
			{ name: 'undefined', result: undefined },
		])('does not move focus when a function returns $name [dlg-227]', async ({ result }) => {
			host.finalFocus.set(() => result);
			await open();
			get('inside-1').focus();

			await closeWithPointer();
			await until(fixture, () => find('popup') === null);
			await frame();

			expect(document.activeElement).not.toBe(get('trigger'));
		});

		it('calls a function while the refs inside the popup are still set [dlg-228]', async () => {
			host.finalFocus.set(() => (find('inside-2')?.isConnected === true ? get('outside-target') : true));
			await open();

			await closeWithPointer();

			await until(fixture, () => document.activeElement === get('outside-target'));
		});
	});

	it('moves focus to the popup when the focused element inside it is removed [dlg-241]', async () => {
		host.content.set('removable');
		await open();
		const remove = get('remove');
		remove.focus();
		expect(document.activeElement).toBe(remove);

		await userEvent.click(remove);

		const popup = get('popup');
		await until(fixture, () => document.activeElement === popup);
	});
});
