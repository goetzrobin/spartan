import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BrnDialogImports } from '../index';
import { clickMouse, fire } from './brn-dialog-dismiss-testing.test';
import { brnDialogChangeDetectionModes, find, frame, get, settle, wait } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog>
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="popup" style="position: fixed; top: 100px; left: 100px">
				@if (removable()) {
					<button data-testid="remove" (click)="removable.set(false)">Remove</button>
				}
				<input data-testid="inside-1" />
			</div>
		</div>
	`,
})
class FocusFramesHost {
	public readonly removable = signal(true);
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

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await wait(25);
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

function blurActive(): void {
	const active = document.activeElement;
	if (active instanceof HTMLElement) active.blur();
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog focus frames (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<FocusFramesHost>;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(FocusFramesHost);
		await settle(fixture);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		fixture.destroy();
	});

	it('moves focus into the popup one frame after a mouse press opens it [dlg-222]', async () => {
		const runFrames = holdFrames();

		clickMouse(get('trigger'));
		fixture.detectChanges();
		await wait(50);
		expect(find('inside-1')).not.toBeNull();
		expect(document.activeElement).not.toBe(get('remove'));

		runFrames();
		expect(document.activeElement).toBe(get('remove'));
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
	])('$name [dlg-240]', async ({ moveFocus, focused }) => {
		clickMouse(get('trigger'));
		await until(fixture, () => find('popup') !== null && document.activeElement === find('remove'));
		await frame();
		const runFrames = holdFrames();

		fire(get('remove'), 'click', { detail: 1 });
		fixture.detectChanges();
		await wait(50);
		expect(find('remove')).toBeNull();
		expect(document.activeElement).toBe(get('popup'));

		moveFocus();
		runFrames();

		expect(document.activeElement).toBe(focused());
	});
});
