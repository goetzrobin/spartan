import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelect, BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			#select="brnSelect"
			[open]="open()"
			[defaultOpen]="defaultOpen()"
			(openChangeDetails)="details($event)"
			(openChangeComplete)="completed.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem value="a">a</div>
				<div brnSelectItem value="b">b</div>
			</div>
		</div>
	`,
})
class OpenChangeHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly defaultOpen = signal(false);
	public readonly completed: boolean[] = [];
	public readonly changes: BrnPopoverChangeDetails[] = [];
	public cancelOpen = false;
	public holdFirstClose = false;

	public details(details: BrnPopoverChangeDetails): void {
		this.changes.push(details);
		if (details.open && this.cancelOpen) details.cancel();
		if (details.open || !this.holdFirstClose || this.changes.filter((change) => !change.open).length > 1) return;
		details.preventUnmountOnClose();
		details.cancel();
	}
}

type Fixture = ComponentFixture<OpenChangeHost>;

async function render(setup: (host: OpenChangeHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(OpenChangeHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

function popupShown(): boolean {
	return find('popup')?.checkVisibility() ?? false;
}

function select(fixture: Fixture): BrnSelect {
	return fixture.debugElement.query(By.directive(BrnSelect)).injector.get(BrnSelect);
}

function expectPopupClosed(): void {
	expect(popupShown()).toBe(false);
	expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
}

function reasons(host: OpenChangeHost): readonly (readonly [boolean, string])[] {
	return host.changes.map((change) => [change.open, change.reason] as const);
}

describe('popupConformanceTests open changes on the select rewrite', () => {
	it('reports every close request while `open={true}` keeps the popup open [sel-427]', async () => {
		const fixture = await render((host) => host.open.set(true));
		const host = fixture.componentInstance;

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(popupShown()).toBe(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);

		expect(reasons(host)).toEqual([
			[false, 'escape-key'],
			[false, 'escape-key'],
		]);
		expect(popupShown()).toBe(true);
	});

	it('is ignored when `open={false}` is passed [sel-429]', async () => {
		await render((host) => {
			host.defaultOpen.set(true);
			host.open.set(false);
		});

		expect(popupShown()).toBe(false);
	});

	it('is ignored when `open={true}` is passed, so Escape cannot close [sel-430]', async () => {
		const fixture = await render((host) => {
			host.defaultOpen.set(true);
			host.open.set(true);
		});
		expect(popupShown()).toBe(true);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);

		expect(popupShown()).toBe(true);
	});

	it('is called with the new open state and the change details [sel-431]', async () => {
		const fixture = await render();
		const host = fixture.componentInstance;
		expect(host.changes).toEqual([]);

		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(popupShown()).toBe(true);
		});
		expect(reasons(host)).toEqual([[true, 'trigger-press']]);

		await userEvent.keyboard('{Escape}');
		await until(fixture, expectPopupClosed);
		expect(reasons(host)).toEqual([
			[true, 'trigger-press'],
			[false, 'escape-key'],
		]);
	});

	it('keeps the popup closed when the open change is canceled [sel-432]', async () => {
		const fixture = await render((host) => {
			host.cancelOpen = true;
		});
		const host = fixture.componentInstance;

		await userEvent.click(get('trigger'));
		await settle(fixture);

		expect(reasons(host)).toEqual([[true, 'trigger-press']]);
		expectPopupClosed();
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
	});

	it('is not called when the `close` action is called while closed [sel-433]', async () => {
		const fixture = await render();

		select(fixture).api.close();
		await settle(fixture);

		expect(fixture.componentInstance.changes).toEqual([]);
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
	});

	it('is not called when the `close` action is called after the `open` prop opened and closed the popup [sel-434]', async () => {
		const fixture = await render((host) => host.open.set(false));
		const host = fixture.componentInstance;

		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(host.changes.some((change) => change.open)).toBe(true);
		});
		host.open.set(true);
		await settle(fixture);
		host.open.set(false);
		await until(fixture, expectPopupClosed);
		host.changes.length = 0;

		select(fixture).api.close();
		await settle(fixture);

		expect(host.changes).toEqual([]);
		expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
	});

	it('is called when the `close` action is called while open [sel-435]', async () => {
		const fixture = await render((host) => host.defaultOpen.set(true));
		const host = fixture.componentInstance;
		expect(popupShown()).toBe(true);

		select(fixture).api.close();
		await settle(fixture);

		expect(reasons(host)).toEqual([[false, 'imperative-action']]);
		await until(fixture, expectPopupClosed);
	});

	it('closes normally after a canceled close that asked to keep the popup mounted [sel-441]', async () => {
		const fixture = await render((host) => {
			host.defaultOpen.set(true);
			host.holdFirstClose = true;
		});
		const host = fixture.componentInstance;

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(popupShown()).toBe(true);

		await userEvent.keyboard('{Escape}');
		await until(fixture, expectPopupClosed);

		expect(host.changes.filter((change) => !change.open)).toHaveLength(2);
		expect(host.completed).toEqual([true, false]);
	});
});
