import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { HlmTabsImports } from '../index';

@Component({
	imports: [HlmTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-tabs [(value)]="active" activationMode="manual" (tabActivated)="activations.push($event)">
			<hlm-paginated-tabs-list [activateOnFocus]="activateOnFocus()" (selectFocusedIndex)="focusedIndexes.push($event)">
				@for (key of keys; track key) {
					<button hlmTabsTrigger [value]="key" [attr.data-testid]="'trigger-' + key">Tab {{ key }}</button>
				}
			</hlm-paginated-tabs-list>
			@for (key of keys; track key) {
				<div hlmTabsContent [value]="key" [attr.data-testid]="'content-' + key">Panel {{ key }}</div>
			}
		</hlm-tabs>
	`,
})
class Paginated {
	public readonly keys = ['A', 'B', 'C'];
	public readonly active = signal<string | null | undefined>('A');
	public readonly activateOnFocus = signal<boolean | null>(null);
	public readonly activations: unknown[] = [];
	public readonly focusedIndexes: number[] = [];
}

@Component({
	imports: [HlmTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-tabs defaultValue="account" data-testid="root">
			<hlm-tabs-list aria-label="tabs example" data-testid="list">
				<button hlmTabsTrigger value="account" data-testid="account">Account</button>
				<button hlmTabsTrigger value="password" data-testid="password" disabled>Password</button>
				<hlm-tabs-indicator data-testid="indicator" />
			</hlm-tabs-list>
			<div hlmTabsContent value="account" data-testid="account-panel">Account panel</div>
			<ng-template hlmTabsPresence="password">
				<div hlmTabsContent data-testid="password-panel">Password panel</div>
			</ng-template>
		</hlm-tabs>
	`,
})
class Styled {}

@Component({
	imports: [HlmTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-tabs defaultValue="A">
			<hlm-tabs-list>
				<button hlmTabsTrigger value="A" data-testid="default-A">A</button>
				<button hlmTabsTrigger value="B" data-testid="default-B">B</button>
			</hlm-tabs-list>
		</hlm-tabs>
		<hlm-tabs defaultValue="A" activationMode="automatic">
			<hlm-tabs-list>
				<button hlmTabsTrigger value="A" data-testid="automatic-A">A</button>
				<button hlmTabsTrigger value="B" data-testid="automatic-B">B</button>
			</hlm-tabs-list>
		</hlm-tabs>
	`,
})
class Activation {}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
	fixture.detectChanges();
}

function get(testId: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
	if (element === null) throw new Error(`no element with data-testid ${testId}`);
	return element;
}

describe('HlmTabsPaginatedList manual activation', () => {
	const setup = async (): Promise<ComponentFixture<Paginated>> => {
		const fixture = TestBed.createComponent(Paginated);
		await settle(fixture);
		fixture.componentInstance.active.set('C');
		await settle(fixture);
		get('trigger-B').focus();
		await settle(fixture);
		return fixture;
	};

	it('should activate the focused tab on Enter [old-tab-31]', async () => {
		const fixture = await setup();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(fixture.componentInstance.active()).toBe('B');
	});

	it('should activate the focused tab on Space [old-tab-32]', async () => {
		const fixture = await setup();
		await userEvent.keyboard(' ');
		await settle(fixture);
		expect(fixture.componentInstance.active()).toBe('B');
	});

	it('should emit selectFocusedIndex when activating the first tab with no selection [old-tab-33]', async () => {
		const fixture = TestBed.createComponent(Paginated);
		fixture.componentInstance.active.set(null);
		await settle(fixture);
		get('trigger-A').focus();
		await settle(fixture);
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(fixture.componentInstance.focusedIndexes).toEqual([0]);
		expect(fixture.componentInstance.active()).toBe('A');
	});
});

describe('HlmTabsPaginatedList activateOnFocus', () => {
	it('forwards the input to the one list that owns it, over the activation mode of the root', async () => {
		const fixture = TestBed.createComponent(Paginated);
		await settle(fixture);
		get('trigger-B').focus();
		await settle(fixture);
		expect(fixture.componentInstance.active()).toBe('A');
		fixture.componentInstance.activateOnFocus.set(true);
		await settle(fixture);
		get('trigger-C').focus();
		await settle(fixture);
		expect(fixture.componentInstance.active()).toBe('C');
	});
});

describe('HlmTabs', () => {
	it('moves focus without selecting by default, and selects on focus when automatic', async () => {
		const fixture = TestBed.createComponent(Activation);
		await settle(fixture);

		get('default-A').focus();
		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);
		expect(get('default-B')).toHaveFocus();
		expect(get('default-A')).toHaveAttribute('aria-selected', 'true');
		expect(get('default-B')).toHaveAttribute('aria-selected', 'false');
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(get('default-B')).toHaveAttribute('aria-selected', 'true');

		get('automatic-A').focus();
		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);
		expect(get('automatic-B')).toHaveFocus();
		expect(get('automatic-B')).toHaveAttribute('aria-selected', 'true');
	});

	it('carries the slots, the styles and the brain behaviour', async () => {
		const fixture = TestBed.createComponent(Styled);
		await settle(fixture);
		expect(get('root')).toHaveAttribute('data-slot', 'tabs');
		expect(get('root')).toHaveAttribute('data-orientation', 'horizontal');
		expect(get('list')).toHaveAttribute('data-slot', 'tabs-list');
		expect(get('list')).toHaveAttribute('role', 'tablist');
		expect(get('list')).toHaveAttribute('data-variant', 'default');
		expect(get('account')).toHaveAttribute('data-slot', 'tabs-trigger');
		expect(get('account')).toHaveAttribute('aria-selected', 'true');
		expect(get('account')).toHaveAttribute('data-active');
		expect(get('password')).toHaveAttribute('aria-disabled', 'true');
		expect(get('account-panel')).toHaveAttribute('data-slot', 'tabs-content');
		expect(get('account-panel')).not.toHaveAttribute('hidden');
		expect(document.querySelector('[data-testid="password-panel"]')).toBeNull();
		expect(get('indicator')).toHaveAttribute('data-slot', 'tabs-indicator');
		expect(get('indicator')).not.toHaveAttribute('hidden');
		expect(get('indicator').style.getPropertyValue('--active-tab-width')).not.toBe('');
	});
});
