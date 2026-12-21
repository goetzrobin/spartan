import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect side="right" [alignItemWithTrigger]="false">
			<button brnSelectTrigger data-testid="trigger">Trigger</button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="apple">apple</div>
			</div>
		</div>
	`,
})
class SideHost {}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 100px; padding-left: 10px">
			<div brnSelect defaultValue="apple">
				<button brnSelectTrigger data-testid="trigger" style="width: 120px; height: 36px">
					<brn-select-value />
				</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup" style="max-height: none">
					<div brnSelectItem value="apple">apple</div>
					<div brnSelectItem value="orange">orange</div>
				</div>
			</div>
		</div>
	`,
})
class AlignedHost {}

function listbox(): HTMLElement | null {
	return (
		Array.from(document.querySelectorAll<HTMLElement>('[role="listbox"]')).find((element) =>
			element.checkVisibility(),
		) ?? null
	);
}

async function render<Host>(host: new () => Host): Promise<ComponentFixture<Host>> {
	const fixture = TestBed.createComponent(host);
	await settle(fixture);
	return fixture;
}

describe('SelectTrigger.test.tsx › style hooks on the rewrite', () => {
	it('sets data-popup-side to the current popup side [sel-384]', async () => {
		const fixture = await render(SideHost);
		const trigger = get('trigger');
		expect(trigger.hasAttribute('data-popup-side')).toBe(false);

		await userEvent.click(trigger);

		await until(fixture, () => {
			expect(listbox()).not.toBe(null);
		});
		await until(fixture, () => {
			expect(trigger.getAttribute('data-popup-side')).toBe('right');
		});

		await userEvent.click(document.body, { position: { x: 5, y: 500 }, force: true });

		await until(fixture, () => {
			expect(listbox()).toBe(null);
		});
		expect(trigger.hasAttribute('data-popup-side')).toBe(false);
	});

	it('sets data-popup-side to the resolved side when alignItemWithTrigger is active [sel-385]', async () => {
		const fixture = await render(AlignedHost);
		const trigger = get('trigger');

		await userEvent.click(trigger);

		await until(fixture, () => {
			expect(get('popup').parentElement?.getAttribute('data-side')).toBe('none');
		});
		await until(fixture, () => {
			expect(trigger.getAttribute('data-popup-side')).toBe('bottom');
		});
	});
});
