import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnCloseReaction } from '@spartan-ng/brain/core';
import { userEvent } from 'vitest/browser';
import { BrnPopover, BrnPopoverImports } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover side="bottom" [sideOffset]="60">
			<button
				brnPopoverTrigger
				openOnHover
				[delay]="0"
				[closeDelay]="0"
				data-testid="trigger"
				style="position: fixed; top: 40px; left: 100px; width: 120px; height: 30px"
			>
				Open
			</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup" style="width: 120px; height: 80px">Popup</div>
		</div>
	`,
})
class ReversalHost {
	public readonly popover = viewChild.required(BrnPopover);
}

async function moveTo(x: number, y: number): Promise<void> {
	const target = document.elementFromPoint(x, y) ?? document.documentElement;
	const box = target.getBoundingClientRect();
	await userEvent.hover(target, { position: { x: x - box.left, y: y - box.top }, force: true });
}

describe.each(brnChangeDetectionModes)('BrnPopover pointer reversal (%s)', (_mode, providers) => {
	async function halfWay(reaction: BrnCloseReaction | null): Promise<ComponentFixture<ReversalHost>> {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(ReversalHost);
		await settle(fixture);
		if (reaction !== null) fixture.componentInstance.popover().behavior.add({ pointerReversal: () => reaction });
		await moveTo(160, 55);
		await until(fixture, () => find('popup') !== null);
		await settle(fixture);
		expect(get('popup').getBoundingClientRect().top).toBeGreaterThan(120);
		await moveTo(160, 80);
		await moveTo(160, 110);
		await settle(fixture);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		return fixture;
	}

	it('closes when the pointer turns back while it is still between the trigger and the popup', async () => {
		const fixture = await halfWay('closes');
		await moveTo(160, 90);
		await until(fixture, () => find('popup') === null);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	});

	it.each([null, 'ignored'] as const)(
		'stays open when the pointer turns back, with the reaction %s',
		async (reaction) => {
			const fixture = await halfWay(reaction);
			await moveTo(160, 90);
			await settle(fixture);
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		},
	);

	it('stays open when the pointer goes on to the popup', async () => {
		const fixture = await halfWay('closes');
		await moveTo(160, 160);
		await settle(fixture);
		expect(get('popup').matches(':hover')).toBe(true);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});
});
