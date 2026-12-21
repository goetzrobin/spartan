import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFinalFocus } from '@spartan-ng/brain/popover-next';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnDialogImports } from '../index';
import { brnDialogChangeDetectionModes, find, get, settle, wait } from './brn-dialog-testing';

@Component({
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [finalFocus]="finalFocus()">
			<button brnDialogTrigger data-testid="trigger">Open</button>
			<div brnDialogPopup *brnDialogPortal data-testid="popup" style="position: fixed; top: 100px; left: 100px">
				<input data-testid="inside-1" />
				<button brnDialogClose data-testid="close">Close</button>
			</div>
		</div>
		<div data-testid="wrapper">
			<button data-testid="wrapper-target">Wrapper target</button>
		</div>
	`,
})
class FocusRingHost {
	public readonly finalFocus = signal<BrnFinalFocus>(true);
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await wait(25);
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

describe.each(brnDialogChangeDetectionModes)('BrnDialog focus ring and target (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<FocusRingHost>;
	let host: FocusRingHost;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(FocusRingHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		fixture.destroy();
	});

	async function openAndFocusInside(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup') !== null && !get('popup').hidden);
		get('inside-1').focus();
	}

	it('focuses the first tabbable element inside a target that is not focusable [dlg-226]', async () => {
		host.finalFocus.set(get('wrapper'));
		await openAndFocusInside();

		await userEvent.click(get('close'));

		await until(fixture, () => document.activeElement === get('wrapper-target'));
	});

	it.each([
		{ name: 'shows', closeWith: 'keyboard', options: { preventScroll: true, focusVisible: true } },
		{ name: 'leaves', closeWith: 'pointer', options: { preventScroll: true } },
	])(
		'$name the focus ring of the trigger it returns to after a $closeWith close [dlg-229]',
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

	it('does not scroll the page to the trigger it returns focus to [dlg-230]', async () => {
		await openAndFocusInside();
		const trigger = get('trigger');
		const focus = vi.spyOn(trigger, 'focus');

		await userEvent.keyboard('{Escape}');

		await until(fixture, () => document.activeElement === trigger);
		expect(focus.mock.lastCall?.[0]).toMatchObject({ preventScroll: true });
	});
});
