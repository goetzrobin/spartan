import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="open()" [triggerId]="activeTrigger()" (openChangeDetails)="changed($event)">
			<button brnPopoverTrigger id="trigger-1" data-testid="trigger-1">Trigger 1</button>
			<button brnPopoverTrigger id="trigger-2" data-testid="trigger-2">Trigger 2</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<span data-testid="content">Content</span>
				<button brnPopoverClose data-testid="close">Close</button>
			</div>
		</div>
		<button data-testid="opener" (mousedown)="$event.preventDefault()" (click)="openSecond()">
			Open Trigger 2 without focus
		</button>
	`,
})
class ActiveTriggerHost {
	public readonly open = signal(false);
	public readonly activeTrigger = signal<string | null>(null);

	public changed(details: BrnPopoverChangeDetails): void {
		this.activeTrigger.set(details.triggerId);
		this.open.set(details.open);
	}

	public openSecond(): void {
		this.open.set(true);
		this.activeTrigger.set('trigger-2');
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnPopover #popover="brnPopover">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<button brnPopoverClose data-testid="close">Close</button>
			</div>
		</div>
		<button data-testid="opener" (mousedown)="$event.preventDefault()" (click)="popover.api.open()">
			Open by code
		</button>
	`,
})
class ProgramHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover defaultOpen>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				<button brnPopoverClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class DefaultOpenHost {}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function until(fixture: ComponentFixture<unknown>, check: () => void): Promise<void> {
	await expect
		.poll(async () => {
			await settle(fixture);
			check();
			return true;
		})
		.toBe(true);
}

describe.each(brnChangeDetectionModes)(
	'<Popover.Root /> final focus after an open without an opening interaction (%s)',
	(_mode, providers) => {
		beforeEach(() => {
			TestBed.configureTestingModule({ providers });
		});

		it('returns focus to the active trigger when opening programmatically from body focus [detached-14]', async () => {
			const fixture = TestBed.createComponent(ActiveTriggerHost);
			await settle(fixture);
			const trigger1 = get('trigger-1');
			const trigger2 = get('trigger-2');

			await userEvent.click(trigger1);
			await until(fixture, () => {
				expect(find('close')).not.toBe(null);
			});
			await userEvent.click(get('close'));
			await until(fixture, () => {
				expect(document.activeElement).toBe(trigger1);
			});

			trigger1.blur();
			expect(document.activeElement).toBe(document.body);

			await userEvent.click(get('opener'));
			await until(fixture, () => {
				expect(get('content').checkVisibility()).toBe(true);
			});

			await userEvent.click(get('close'));
			await until(fixture, () => {
				expect(document.activeElement).toBe(trigger2);
			});
		});

		it('returns focus to its trigger when api.open() ran with focus on the body, on Escape and on a close press', async () => {
			const fixture = TestBed.createComponent(ProgramHost);
			await settle(fixture);
			expect(document.activeElement).toBe(document.body);

			await userEvent.click(get('opener'));
			await until(fixture, () => {
				expect(find('popup')).not.toBe(null);
			});
			await userEvent.keyboard('{Escape}');
			await until(fixture, () => {
				expect(find('popup')).toBe(null);
				expect(document.activeElement).toBe(get('trigger'));
			});

			get('trigger').blur();
			expect(document.activeElement).toBe(document.body);
			await userEvent.click(get('opener'));
			await until(fixture, () => {
				expect(find('close')).not.toBe(null);
			});
			await userEvent.click(get('close'));
			await until(fixture, () => {
				expect(document.activeElement).toBe(get('trigger'));
			});
		});

		it('returns focus to the element focused before api.open() when it is still connected, not to the trigger', async () => {
			const fixture = TestBed.createComponent(ProgramHost);
			await settle(fixture);
			get('before').focus();

			await userEvent.click(get('opener'));
			await until(fixture, () => {
				expect(find('popup')).not.toBe(null);
			});
			await userEvent.keyboard('{Escape}');
			await until(fixture, () => {
				expect(find('popup')).toBe(null);
				expect(document.activeElement).toBe(get('before'));
			});
		});

		it('returns focus to its trigger when a popover that was open by default closes', async () => {
			const fixture = TestBed.createComponent(DefaultOpenHost);
			await settle(fixture);
			await until(fixture, () => {
				expect(find('close')).not.toBe(null);
			});

			await userEvent.keyboard('{Escape}');
			await until(fixture, () => {
				expect(find('popup')).toBe(null);
				expect(document.activeElement).toBe(get('trigger'));
			});
		});
	},
);
