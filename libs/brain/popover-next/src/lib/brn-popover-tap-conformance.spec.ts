import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { find, get, reasons, settle, tapWithTouch, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" (openChangeDetails)="changes.push($event)">
			<button brnPopoverTrigger [id]="triggerId()" data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Content</div>
		</div>
	`,
})
class TapHost {
	public readonly triggerId = signal('trigger-a');
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

describe.each(brnChangeDetectionModes)('BrnPopover popup conformance, trigger (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<TapHost>;
	let host: TapHost;
	let firstTrigger: HTMLElement;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(TapHost);
		host = fixture.componentInstance;
		fixture.detectChanges();
		firstTrigger = get('trigger');
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	describe('touch', () => {
		it('opens on a tap on the trigger [conformance-32]', async () => {
			tapWithTouch(get('trigger'));

			await until(fixture, () => find('popup') !== null);
			expect(reasons(host.changes)).toEqual([{ open: true, reason: 'trigger-press' }]);
		});

		it('closes on another tap on the trigger [conformance-33]', async () => {
			tapWithTouch(get('trigger'));
			await until(fixture, () => find('popup') !== null);

			tapWithTouch(get('trigger'));

			await until(fixture, () => find('popup') === null);
		});
	});

	describe('trigger DOM node', () => {
		it('keeps the same node from the first commit through open and close [conformance-35]', async () => {
			const trigger = firstTrigger;

			await userEvent.click(trigger);
			await until(fixture, () => find('popup') !== null);
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);
			expect(get('trigger')).toBe(trigger);

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => find('popup') === null);
			expect(get('trigger')).toBe(trigger);
		});

		it('keeps the same node when the `id` prop changes [conformance-36]', async () => {
			const trigger = get('trigger');
			expect(trigger.id).toBe('trigger-a');

			host.triggerId.set('trigger-b');
			await settle(fixture);

			expect(get('trigger').id).toBe('trigger-b');
			expect(get('trigger')).toBe(trigger);
		});
	});
});
