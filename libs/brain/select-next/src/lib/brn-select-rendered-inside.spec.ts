import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until, wait } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect itemsMounted="on-open" [alignItemWithTrigger]="false" [(value)]="value" data-testid="select">
			<button brnSelectTrigger data-testid="trigger">Pick</button>
			<div #first data-testid="first"></div>
			<div #second data-testid="second"></div>
			<div
				brnSelectPopup
				*brnSelectPortal="let ctx; container: container() === 'first' ? first : second"
				data-testid="popup"
			>
				<p data-testid="note">Pick a fruit</p>
				<div brnSelectItem value="Apple" data-testid="Apple">Apple</div>
				<div brnSelectItem value="Banana" data-testid="Banana">Banana</div>
			</div>
		</div>
	`,
})
class InsideHost {
	public readonly value = signal<unknown>(null);
	public readonly container = signal<'first' | 'second'>('first');
}

async function opened(): Promise<ComponentFixture<InsideHost>> {
	const fixture = TestBed.createComponent(InsideHost);
	await settle(fixture);
	await open(fixture);
	return fixture;
}

async function open(fixture: ComponentFixture<InsideHost>): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => expect(get('popup').checkVisibility()).toBe(true));
	await wait(50);
}

describe('select-dropdown-press.test.ts › rendered inside the select', () => {
	it('stays open when non-focusable content is pressed [ngsel-26]', async () => {
		const fixture = await opened();
		expect(get('select').contains(get('popup'))).toBe(true);
		await userEvent.click(get('note'));
		await wait(100);
		await settle(fixture);

		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(get('popup').contains(document.activeElement)).toBe(true);
	});

	it('selects a pressed option and closes [ngsel-27]', async () => {
		const fixture = await opened();
		await wait(400);
		await userEvent.click(get('Banana'));
		await until(fixture, () => expect(find('popup')).toBeNull());

		expect(fixture.componentInstance.value()).toBe('Banana');
	});
});

describe('select-primitive.test.ts › container', () => {
	it('renders the popup into the updated container when it changes between opens [ngsel-159]', async () => {
		const fixture = await opened();
		expect(get('first').contains(get('popup'))).toBe(true);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(find('popup')).toBeNull());

		fixture.componentInstance.container.set('second');
		await settle(fixture);
		await open(fixture);

		expect(get('second').contains(get('popup'))).toBe(true);
		expect(get('first').childElementCount).toBe(0);
	});
});
