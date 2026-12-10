import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { itemAt } from '@spartan-ng/brain/testing';
import { BrnPopover, BrnPopoverImports } from '../index';
import type { BrnFinalFocus } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input data-testid="elsewhere" />
		<div brnPopover [finalFocus]="finalFocus()">
			@if (showTrigger()) {
				<button brnPopoverTrigger data-testid="trigger">Open</button>
			}
			<div brnPopoverContent *brnPopoverPortal data-testid="content" [id]="popupId() ?? undefined">
				<input data-testid="first" />
				<button brnPopoverClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class FinalFocusHost {
	public readonly finalFocus = signal<BrnFinalFocus>(true);
	public readonly showTrigger = signal(true);
	public readonly popupId = signal<string | null>(null);
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const focused = () => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName ?? '';
const isOpen = () => document.querySelector('[data-testid="content"]') !== null;

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, target: Element): Promise<void> {
	target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	target.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	await settle(fixture);
}

async function shadowClick(fixture: ComponentFixture<unknown>, target: Element): Promise<void> {
	const init = { bubbles: true, composed: true };
	target.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerType: 'mouse' }));
	target.dispatchEvent(new MouseEvent('mouseup', init));
	target.dispatchEvent(new MouseEvent('click', { ...init, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover focus after close (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function open(setup: (host: FinalFocusHost) => void = () => undefined) {
		const fixture = TestBed.createComponent(FinalFocusHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		await press(fixture, get('trigger'));
		expect(isOpen()).toBe(true);
		return fixture;
	}

	it('focuses a finalFocus element on close [ngp-11]', async () => {
		const fixture = await open((host) => host.finalFocus.set(get('elsewhere')));
		await press(fixture, get('close'));
		expect(isOpen()).toBe(false);
		expect(focused()).toBe('elsewhere');
	});

	it('calls a finalFocus function with the close reason and focuses what it returns [ngp-12]', async () => {
		const reasons: string[] = [];
		const fixture = await open((host) =>
			host.finalFocus.set((reason) => {
				reasons.push(reason);
				return get('elsewhere');
			}),
		);
		get('first').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await settle(fixture);
		expect(reasons).toEqual(['escape-key']);
		expect(focused()).toBe('elsewhere');
	});

	it('a finalFocus function returning true focuses the trigger, and false focuses nothing', async () => {
		const fixture = await open((host) => host.finalFocus.set(() => true));
		await press(fixture, get('close'));
		expect(focused()).toBe('trigger');
		fixture.componentInstance.finalFocus.set(() => false);
		await press(fixture, get('trigger'));
		get('first').focus();
		await press(fixture, get('close'));
		expect(isOpen()).toBe(false);
		expect(focused()).not.toBe('trigger');
	});

	it('falls back to the trigger when the element that had focus before a program open is gone', async () => {
		const fixture = TestBed.createComponent(FinalFocusHost);
		await settle(fixture);
		const before = document.createElement('button');
		document.body.append(before);
		before.focus();
		itemAt(fixture.debugElement.children, 1, 'fixture.debugElement.children').injector.get(BrnPopover).api.open();
		await settle(fixture);
		expect(isOpen()).toBe(true);
		before.remove();
		await press(fixture, get('close'));
		expect(isOpen()).toBe(false);
		expect(focused()).toBe('trigger');
	});

	it('goes to the trigger when a finalFocus function returns null, and nowhere when it returns undefined', async () => {
		const fixture = await open((host) => host.finalFocus.set(() => null));
		await press(fixture, get('close'));
		expect(focused()).toBe('trigger');

		fixture.componentInstance.finalFocus.set(() => undefined);
		await press(fixture, get('trigger'));
		get('first').focus();
		await press(fixture, get('close'));
		expect(isOpen()).toBe(false);
		expect(focused()).not.toBe('trigger');
	});

	it('focuses finalFocus when the trigger was removed while open [ngp-10]', async () => {
		const fixture = await open((host) => host.finalFocus.set(get('elsewhere')));
		fixture.componentInstance.showTrigger.set(false);
		await settle(fixture);
		await press(fixture, get('close'));
		expect(isOpen()).toBe(false);
		expect(focused()).toBe('elsewhere');
	});

	it('returns focus to the trigger after a press on the page root [ngp-17]', async () => {
		const fixture = await open();
		get('first').focus();
		await press(fixture, document.documentElement);
		expect(isOpen()).toBe(false);
		expect(focused()).toBe('trigger');
	});

	it('focuses a control whose shadow content an outside click landed on [ngp-20]', async () => {
		const fixture = await open();
		get('first').focus();
		const host = document.body.appendChild(document.createElement('div'));
		host.tabIndex = 0;
		const label = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('span'));
		try {
			await shadowClick(fixture, label);
			expect(isOpen()).toBe(false);
			expect(document.activeElement).toBe(host);
		} finally {
			host.remove();
		}
	});

	it('focuses the shadow button a slotted label belongs to, not an outer host [ngp-21]', async () => {
		const fixture = await open();
		get('first').focus();
		const outer = document.body.appendChild(document.createElement('div'));
		outer.tabIndex = 0;
		const host = outer.appendChild(document.createElement('div'));
		const shadow = host.attachShadow({ mode: 'open' });
		shadow.innerHTML = '<button><slot></slot></button>';
		const label = host.appendChild(document.createElement('span'));
		try {
			await shadowClick(fixture, label);
			expect(isOpen()).toBe(false);
			expect(shadow.activeElement).toBe(shadow.querySelector('button'));
		} finally {
			outer.remove();
		}
	});

	it('points aria-controls at the popup, also when the popup has its own id [conformance-19, conformance-22]', async () => {
		const fixture = await open();
		expect(get('trigger').getAttribute('aria-controls')).toBe(get('content').id);
		expect(get('content').id).not.toBe('');
		await press(fixture, get('close'));
		fixture.componentInstance.popupId.set('my-popup');
		await press(fixture, get('trigger'));
		expect(get('content').id).toBe('my-popup');
		expect(get('trigger').getAttribute('aria-controls')).toBe('my-popup');
	});
});

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside-control">Outside</button>
		<div brnPopover [open]="open()" (openChange)="asked.push($event)">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">
				<button data-testid="inner-control">Inner</button>
			</div>
		</div>
	`,
})
class ControlledFocusHost {
	public readonly open = signal(true);
	public readonly asked: boolean[] = [];
}

describe.each(brnChangeDetectionModes)('BrnPopover focus after a later controlled close (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('focuses the control of the outside press that asked to close, not the control of a later press [ngp-13]', async () => {
		const fixture = TestBed.createComponent(ControlledFocusHost);
		await settle(fixture);
		expect(isOpen()).toBe(true);
		get('inner-control').focus();
		await press(fixture, get('outside-control'));
		expect(fixture.componentInstance.asked).toEqual([false]);
		expect(isOpen()).toBe(true);
		await press(fixture, get('inner-control'));
		expect(focused()).toBe('inner-control');
		get('content').focus();
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(isOpen()).toBe(false);
		expect(focused()).toBe('outside-control');
	});
});
