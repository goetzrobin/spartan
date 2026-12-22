import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { BrnFinalFocus } from '../index';
import { BrnPopoverImports } from '../index';
import { find, fire, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [finalFocus]="finalFocus()">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup" style="position: fixed; top: 100px; left: 100px">
				@if (removable()) {
					<button data-testid="remove" (click)="removable.set(false)">Remove</button>
				}
				<input data-testid="inside-1" />
				<button brnPopoverClose data-testid="close">Close</button>
			</div>
		</div>
		<div data-testid="wrapper">
			<button data-testid="wrapper-target">Wrapper target</button>
		</div>
	`,
})
class FocusFramesHost {
	public readonly removable = signal(true);
	public readonly finalFocus = signal<BrnFinalFocus>(true);
}

function holdFrames(): () => void {
	const held: FrameRequestCallback[] = [];
	const firstId = 1_000_000;
	const request = vi
		.spyOn(window, 'requestAnimationFrame')
		.mockImplementation((callback) => firstId + held.push(callback) - 1);
	const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
		if (id >= firstId && id < firstId + held.length) held.splice(id - firstId, 1, () => undefined);
	});
	return () => {
		request.mockRestore();
		cancel.mockRestore();
		for (const callback of held) callback(performance.now());
	};
}

function pressTrigger(target: Element): void {
	fire(target, 'pointerdown', { pointerType: 'mouse' });
	fire(target, 'mousedown', { detail: 1 });
	fire(target, 'pointerup', { pointerType: 'mouse' });
	fire(target, 'mouseup', { detail: 1 });
	fire(target, 'click', { detail: 1 });
}

function blurActive(): void {
	const active = document.activeElement;
	if (active instanceof HTMLElement) active.blur();
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe.each(brnChangeDetectionModes)('BrnPopover focus frames (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<FocusFramesHost>;
	let host: FocusFramesHost;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(FocusFramesHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		fixture.destroy();
	});

	async function openAndFocusInside(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup') !== null && document.activeElement === find('remove'));
		get('inside-1').focus();
	}

	it('moves focus into the popup one frame after a mouse press opens it [focus-conformance-5]', async () => {
		const runFrames = holdFrames();

		pressTrigger(get('trigger'));
		fixture.detectChanges();
		await pause(50);
		expect(find('inside-1')).not.toBeNull();
		expect(document.activeElement).toBe(get('remove'));

		runFrames();
		expect(document.activeElement).toBe(get('remove'));
	});

	it('keeps a focus moved inside the popup before the frame of the initial focus', async () => {
		const runFrames = holdFrames();

		pressTrigger(get('trigger'));
		fixture.detectChanges();
		await pause(50);
		get('inside-1').focus();
		runFrames();

		expect(document.activeElement).toBe(get('inside-1'));
	});

	it('focuses the first tabbable element inside a target that is not focusable [focus-conformance-17]', async () => {
		host.finalFocus.set(get('wrapper'));
		await openAndFocusInside();

		await userEvent.click(get('close'));

		await until(fixture, () => document.activeElement === get('wrapper-target'));
	});

	it.each([
		{ name: 'shows', closeWith: 'keyboard', options: { preventScroll: true, focusVisible: true } },
		{ name: 'leaves', closeWith: 'pointer', options: { preventScroll: true } },
	])(
		'$name the focus ring of the trigger it returns to after a $closeWith close [focus-conformance-20]',
		async ({ closeWith, options }) => {
			await openAndFocusInside();
			const trigger = get('trigger');
			const focus = vi.spyOn(trigger, 'focus');

			if (closeWith === 'keyboard') await userEvent.keyboard('{Escape}');
			else await userEvent.click(get('close'));

			await until(fixture, () => document.activeElement === trigger);
			expect(focus.mock.lastCall?.[0]).toStrictEqual(options);
		},
	);

	it('does not scroll the page to the trigger it returns focus to [focus-conformance-21]', async () => {
		await openAndFocusInside();
		const trigger = get('trigger');
		const focus = vi.spyOn(trigger, 'focus');

		await userEvent.keyboard('{Escape}');

		await until(fixture, () => document.activeElement === trigger);
		expect(focus.mock.lastCall?.[0]).toMatchObject({ preventScroll: true });
	});

	it.each([
		{
			name: 'keeps focus that moved elsewhere before the next frame',
			moveFocus: () => get('inside-1').focus(),
			focused: () => get('inside-1'),
		},
		{
			name: 'moves focus to the popup again when it is lost again before the next frame',
			moveFocus: blurActive,
			focused: () => get('popup'),
		},
	])('$name [focus-conformance-33]', async ({ moveFocus, focused }) => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup') !== null && document.activeElement === find('remove'));
		const runFrames = holdFrames();

		fire(get('remove'), 'click', { detail: 1 });
		fixture.detectChanges();
		await pause(50);
		expect(find('remove')).toBeNull();
		expect(document.activeElement).toBe(get('popup'));

		moveFocus();
		runFrames();

		expect(document.activeElement).toBe(focused());
	});

	it('drops the focus re-check of a popover that closed before its frame, also when it reopens', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup') !== null && document.activeElement === find('remove'));
		const runFrames = holdFrames();
		fire(get('remove'), 'click', { detail: 1 });
		fixture.detectChanges();
		await pause(50);
		expect(document.activeElement).toBe(get('popup'));

		get('popup').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
		fixture.detectChanges();
		await pause(50);
		expect(find('popup')).toBeNull();
		pressTrigger(get('trigger'));
		fixture.detectChanges();
		await pause(50);
		expect(find('popup')).not.toBeNull();
		blurActive();
		runFrames();

		expect(document.activeElement).toBe(document.body);
	});

	it('drops the focus re-check of a popover that closes before the render after the focus loss', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup') !== null && document.activeElement === find('remove'));
		const runFrames = holdFrames();
		fire(get('remove'), 'click', { detail: 1 });
		fixture.detectChanges();
		expect(find('remove')).toBeNull();
		await pause(0);
		expect(document.activeElement).toBe(get('popup'));

		get('popup').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
		fixture.detectChanges();
		await pause(50);
		expect(find('popup')).toBeNull();
		pressTrigger(get('trigger'));
		fixture.detectChanges();
		await pause(50);
		expect(find('popup')).not.toBeNull();
		blurActive();
		runFrames();

		expect(document.activeElement).toBe(document.body);
	});

	it('moves focus to the popup when the focused element inside it is removed [focus-conformance-34]', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup') !== null && document.activeElement === find('remove'));

		await userEvent.click(get('remove'));

		await until(fixture, () => document.activeElement === get('popup'));
	});
});
