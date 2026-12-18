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
		<div brnPopover [modal]="false">
			<button brnPopoverTrigger data-testid="trigger">Toggle</button>
			<input data-testid="after-trigger" />
			<div brnPopoverPopup *brnPopoverPortal class="slow-exit" data-testid="content">
				<input data-testid="inside" />
			</div>
		</div>
	`,
})
class ExitHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false">
			<button brnPopoverTrigger data-testid="parent-trigger">Parent trigger</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="parent-content">
				<button data-testid="child-opener" (click)="childOpen.set(true)">Open child programmatically</button>
				<div
					brnPopover
					[modal]="false"
					[open]="childOpen()"
					triggerId="child-reference"
					(openChange)="childOpen.set($event)"
				>
					<button brnPopoverTrigger id="child-reference">Child reference</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="child-content">
						<button brnPopoverClose data-testid="close-child">Close child</button>
					</div>
				</div>
				<button brnPopoverClose data-testid="close-parent">Close parent</button>
			</div>
		</div>
	`,
})
class NestedProgramHost {
	public readonly childOpen = signal(false);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<p data-testid="page">Page</p>
		<div brnPopover [modal]="false" (openChangeDetails)="changes.push($event)">
			<button brnPopoverTrigger id="trigger-a" data-testid="trigger-a">Trigger A</button>
			<button brnPopoverTrigger id="trigger-b" data-testid="trigger-b">Trigger B</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class TwoTriggerHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

const css = `
	.slow-exit { transition: opacity 500ms !important; }
	.slow-exit[data-ending-style] { opacity: 0; }
`;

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

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

async function click(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	await userEvent.click(get(id));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover focus return (%s)', (_mode, providers) => {
	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = css;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('during the exit animation, Tab from the trigger skips the closing popup [root-43]', async () => {
		const fixture = TestBed.createComponent(ExitHost);
		await settle(fixture);
		await click(fixture, 'trigger');
		expect(find('content')).not.toBeNull();
		await click(fixture, 'trigger');
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		expect(document.activeElement).toBe(get('trigger'));
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('after-trigger'));
		await until(fixture, () => find('content') === null);
		expect(document.activeElement).toBe(get('after-trigger'));
		fixture.destroy();
	});

	it('closing nested popovers returns focus in close order: the child to its opener, the parent to its trigger [root-69]', async () => {
		const fixture = TestBed.createComponent(NestedProgramHost);
		await settle(fixture);
		await click(fixture, 'parent-trigger');
		await click(fixture, 'child-opener');
		expect(find('child-content')).not.toBeNull();
		await click(fixture, 'close-child');
		await until(fixture, () => find('child-content') === null);
		expect(document.activeElement).toBe(get('child-opener'));
		expect(find('parent-content')).not.toBeNull();
		await click(fixture, 'close-parent');
		await until(fixture, () => find('parent-content') === null);
		expect(document.activeElement).toBe(get('parent-trigger'));
		fixture.destroy();
	});

	it('an outside press reports the trigger that opened it [root-79]', async () => {
		const fixture = TestBed.createComponent(TwoTriggerHost);
		await settle(fixture);
		await click(fixture, 'trigger-b');
		expect(find('content')).not.toBeNull();
		await click(fixture, 'page');
		await until(fixture, () => find('content') === null);
		const changes = fixture.componentInstance.changes.map(({ open, reason, triggerId }) => ({
			open,
			reason,
			triggerId,
		}));
		expect(changes).toEqual([
			{ open: true, reason: 'trigger-press', triggerId: 'trigger-b' },
			{ open: false, reason: 'outside-press', triggerId: 'trigger-b' },
		]);
		fixture.destroy();
	});

	it('a trigger the browser did not focus on click still gets focus back on close [ngp-19]', async () => {
		const fixture = TestBed.createComponent(TwoTriggerHost);
		await settle(fixture);
		get('outside').focus();
		get('outside').blur();
		const trigger = get('trigger-a');
		trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
		trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
		await settle(fixture);
		expect(find('content')).not.toBeNull();
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		await until(fixture, () => find('content') === null);
		expect(document.activeElement).toBe(trigger);
		fixture.destroy();
	});
});
