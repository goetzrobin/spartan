import {
	ChangeDetectionStrategy,
	Component,
	type EnvironmentProviders,
	type Provider,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import {
	BrnPopover as BrnLegacyPopover,
	BrnPopoverContent as BrnLegacyPopoverContent,
} from '@spartan-ng/brain/popover';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { userEvent } from 'vitest/browser';

const changeDetectionModes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

@Component({
	selector: 'hlm-test-fruit-select',
	imports: [BrnLegacyPopover, BrnLegacyPopoverContent, BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover brnSelect [value]="value()" (valueChange)="value.set($event)">
			<button brnSelectTrigger data-testid="select-trigger">{{ value() }}</button>
			<ng-template brnPopoverContent>
				<div brnSelectContent>
					<div brnSelectList>
						<div brnSelectItem value="apple">Apple</div>
						<div brnSelectItem value="orange">Orange</div>
					</div>
				</div>
			</ng-template>
		</div>
	`,
})
class FruitSelect {
	public readonly value = signal('apple');
}

@Component({
	imports: [BrnPopoverImports, FruitSelect],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger data-testid="popover-trigger">Settings</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="popover-popup">
				<hlm-test-fruit-select />
			</div>
		</div>
	`,
})
class SelectInPopoverHost {}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(changeDetectionModes)('a select inside a popover (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('opens its own popup, not the popover around it [ng-13]', async () => {
		const fixture = TestBed.createComponent(SelectInPopoverHost);
		await settle(fixture);
		const popoverTrigger = find('popover-trigger');
		if (popoverTrigger === null) throw new Error('no popover trigger');
		await userEvent.click(popoverTrigger);
		await settle(fixture);
		const selectTrigger = find('select-trigger');
		if (selectTrigger === null) throw new Error('no select trigger');
		expect(selectTrigger.getAttribute('aria-expanded')).toBe('false');
		await userEvent.click(selectTrigger);
		await settle(fixture);
		expect(selectTrigger.getAttribute('aria-expanded')).toBe('true');
		expect(document.querySelectorAll('[role="option"]')).toHaveLength(2);
		expect(popoverTrigger.getAttribute('aria-expanded')).toBe('true');
		expect(find('popover-popup')).not.toBeNull();
		fixture.destroy();
	});
});
