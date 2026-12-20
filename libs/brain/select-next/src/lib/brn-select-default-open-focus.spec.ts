import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 200px; min-height: 600px">
			<button data-testid="before">Before</button>
			<div brnSelect [defaultOpen]="defaultOpen()" defaultValue="a" #select="brnSelect">
				<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectItem value="a" data-testid="a"><span brnSelectItemText>a</span></div>
					<div brnSelectItem value="b" data-testid="b"><span brnSelectItemText>b</span></div>
				</div>
			</div>
			<button data-testid="opener" (mousedown)="$event.preventDefault()" (click)="select.api.open()">
				Open by code
			</button>
		</div>
	`,
})
class FocusHost {
	public readonly defaultOpen = signal(true);
}

async function opened(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(accessible('listbox')).not.toBe(null);
		expect(get('popup').contains(document.activeElement)).toBe(true);
	});
}

async function renderOpen(): Promise<ComponentFixture<FocusHost>> {
	const fixture = TestBed.createComponent(FocusHost);
	await settle(fixture);
	await opened(fixture);
	return fixture;
}

async function closedOnTrigger(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		expect(document.activeElement).toBe(get('trigger'));
	});
}

describe('<Select.Root /> final focus of a select opened without an opening interaction', () => {
	it('returns focus to the trigger when a select open by default closes on Escape', async () => {
		const fixture = await renderOpen();
		await userEvent.keyboard('{Escape}');
		await closedOnTrigger(fixture);
	});

	it('returns focus to the trigger when an item press closes a select open by default', async () => {
		const fixture = await renderOpen();
		await userEvent.click(get('b'));
		await closedOnTrigger(fixture);
		expect(get('trigger').textContent?.trim()).toBe('b');
	});

	it('returns focus to the trigger when a window resize closes an aligned select open by default', async () => {
		const fixture = await renderOpen();
		window.dispatchEvent(new UIEvent('resize'));
		await closedOnTrigger(fixture);
	});

	it('returns focus to the trigger when api.open() ran with focus on the body', async () => {
		const fixture = TestBed.createComponent(FocusHost);
		fixture.componentInstance.defaultOpen.set(false);
		await settle(fixture);
		expect(document.activeElement).toBe(document.body);

		await userEvent.click(get('opener'));
		await opened(fixture);
		await userEvent.keyboard('{Escape}');
		await closedOnTrigger(fixture);
	});

	it('returns focus to the element focused before api.open() when it is still connected', async () => {
		const fixture = TestBed.createComponent(FocusHost);
		fixture.componentInstance.defaultOpen.set(false);
		await settle(fixture);
		get('before').focus();

		await userEvent.click(get('opener'));
		await opened(fixture);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
			expect(document.activeElement).toBe(get('before'));
		});
	});
});
