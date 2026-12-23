import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopover, type BrnPopoverChangeDetails, BrnPopoverImports } from '../index';
import { find, get, settle } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnPopover [open]="open()" [modal]="false" (openChangeDetails)="changed($event)">
			<button brnPopoverTrigger data-testid="trigger">Trigger</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup"><button data-testid="inside">Inside</button></div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class TabHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly popover = viewChild.required(BrnPopover);
	public readonly reasons: string[] = [];
	public cancels = false;
	public closesInHandler = false;
	public focuses: string | null = null;

	protected changed(details: BrnPopoverChangeDetails): void {
		if (details.open) return;
		this.reasons.push(details.reason);
		if (this.cancels) details.cancel();
		if (this.closesInHandler) this.open.set(false);
		if (this.focuses !== null) get(this.focuses).focus();
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnPopover [modal]="false" (openChangeDetails)="heard('outer', $event)">
			<button brnPopoverTrigger data-testid="outer-trigger">Outer</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="outer">
				<div brnPopover [modal]="false" (openChangeDetails)="heard('inner', $event)">
					<button brnPopoverTrigger data-testid="trigger">Inner</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="popup"><button data-testid="inside">Inside</button></div>
				</div>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class NestedTabHost {
	public readonly closes: string[] = [];

	protected heard(which: string, details: BrnPopoverChangeDetails): void {
		if (details.open) return;
		this.closes.push(`${which}:${details.reason}`);
		if (which === 'inner') details.cancel();
	}
}

describe.each(brnChangeDetectionModes)('Tab out of a popover that stays open (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<TabHost>;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(TabHost);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function tabFrom(id: string, keys: string): Promise<void> {
		get(id).focus();
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	describe.each(['the app cancels the close', 'the app keeps open at true'])('because %s', (because) => {
		beforeEach(async () => {
			const host = fixture.componentInstance;
			host.cancels = because === 'the app cancels the close';
			if (!host.cancels) host.open.set(true);
			await settle(fixture);
			if (host.cancels) await userEvent.click(get('trigger'));
			await settle(fixture);
			expect(find('popup')).not.toBeNull();
		});

		it.each([
			{ keys: '{Shift>}{Tab}{/Shift}', name: 'Shift+Tab', from: 'trigger', to: 'before' },
			{ keys: '{Tab}', name: 'Tab', from: 'inside', to: 'after' },
		])('$name from the $from still moves the focus to the element $to it', async ({ keys, from, to }) => {
			await tabFrom(from, keys);
			expect(document.activeElement?.getAttribute('data-testid')).toBe(to);
			expect(find('popup')).not.toBeNull();
			expect(fixture.componentInstance.reasons).toEqual(['focus-out']);
		});

		it.each([
			{ keys: '{Shift>}{Tab}{/Shift}', name: 'Shift+Tab', from: 'trigger', to: 'before', app: 'after' },
			{ keys: '{Tab}', name: 'Tab', from: 'inside', to: 'after', app: 'before' },
		])('$name moves on also when the app put the focus elsewhere', async ({ keys, from, to, app }) => {
			fixture.componentInstance.focuses = app;
			await tabFrom(from, keys);
			expect(document.activeElement?.getAttribute('data-testid')).toBe(to);
			expect(fixture.componentInstance.reasons).toEqual(['focus-out', 'focus-out']);
		});
	});

	it.each([
		{ keys: '{Shift>}{Tab}{/Shift}', name: 'Shift+Tab', from: 'trigger', to: 'before', on: 'after' },
		{ keys: '{Tab}', name: 'Tab', from: 'inside', to: 'after', on: 'before' },
	])(
		'$name moves the focus once, and an app that closes later leaves it where it is',
		async ({ keys, from, to, on }) => {
			const host = fixture.componentInstance;
			host.open.set(true);
			await settle(fixture);
			await tabFrom(from, keys);
			expect(document.activeElement?.getAttribute('data-testid')).toBe(to);
			get(on).focus();
			await settle(fixture);
			host.open.set(false);
			await settle(fixture);
			expect(host.popover().isOpen()).toBe(false);
			expect(document.activeElement?.getAttribute('data-testid')).toBe(on);
		},
	);

	it.each([
		{ keys: '{Shift>}{Tab}{/Shift}', name: 'Shift+Tab', from: 'trigger', to: 'before' },
		{ keys: '{Tab}', name: 'Tab', from: 'inside', to: 'after' },
	])('$name moves the focus to $to when the app closes in its handler', async ({ keys, from, to }) => {
		const host = fixture.componentInstance;
		host.closesInHandler = true;
		host.open.set(true);
		await settle(fixture);
		await tabFrom(from, keys);
		expect(find('popup')).toBeNull();
		expect(document.activeElement?.getAttribute('data-testid')).toBe(to);
		expect(host.reasons).toEqual(['focus-out']);
	});

	it('takes the focus along when the user came back before the app closes', async () => {
		const host = fixture.componentInstance;
		host.open.set(true);
		await settle(fixture);
		await tabFrom('inside', '{Tab}');
		get('inside').focus();
		await settle(fixture);
		host.open.set(false);
		await settle(fixture);
		expect(find('popup')).toBeNull();
		expect(document.activeElement?.getAttribute('data-testid')).toBe('after');
	});

	it('asks again when the focus came back and leaves a second time', async () => {
		const host = fixture.componentInstance;
		host.cancels = true;
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		await tabFrom('inside', '{Tab}');
		await tabFrom('inside', '{Tab}');
		expect(host.reasons).toEqual(['focus-out', 'focus-out']);
		get('inside').focus();
		await settle(fixture);
		get('before').focus();
		await settle(fixture);
		expect(host.reasons).toEqual(['focus-out', 'focus-out', 'focus-out']);
	});

	it('asks again after a Tab that found nothing to go to', async () => {
		const host = fixture.componentInstance;
		host.cancels = true;
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		for (const id of ['before', 'trigger', 'after']) get(id).tabIndex = -1;
		await tabFrom('inside', '{Tab}');
		expect(host.reasons).toEqual(['focus-out']);
		expect(document.activeElement?.getAttribute('data-testid')).toBe('inside');
		get('after').focus();
		await settle(fixture);
		expect(host.reasons).toEqual(['focus-out', 'focus-out']);
	});

	it.each([
		{ keys: '{Shift>}{Tab}{/Shift}', name: 'Shift+Tab', from: 'trigger', to: 'before' },
		{ keys: '{Tab}', name: 'Tab', from: 'inside', to: 'after' },
	])('$name from the $from moves the focus to $to when the popover closes', async ({ keys, from, to }) => {
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
		await tabFrom(from, keys);
		expect(document.activeElement?.getAttribute('data-testid')).toBe(to);
		expect(fixture.componentInstance.popover().isOpen()).toBe(false);
	});

	it('is asked once for one Tab, and so is the popover around it when the focus leaves that one too', async () => {
		const nested = TestBed.createComponent(NestedTabHost);
		await settle(nested);
		await userEvent.click(get('outer-trigger'));
		await settle(nested);
		await userEvent.click(get('trigger'));
		await settle(nested);
		get('inside').focus();
		await userEvent.keyboard('{Tab}');
		await settle(nested);
		expect(find('outer')).toBeNull();
		expect(nested.componentInstance.closes).toEqual(['inner:focus-out', 'outer:focus-out']);
		nested.destroy();
	});
});
