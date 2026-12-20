import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="padding-top: 120px; padding-left: 32px">
			<button data-testid="replace-options" (click)="replace(true, false)">Replace options</button>
			<button data-testid="replace-options-and-open" (click)="replace(resets(), true)">Replace options and open</button>
			<div
				brnSelect
				[value]="value()"
				(valueChange)="value.set($event)"
				[open]="open()"
				(openChange)="openChanged($event)"
			>
				<button brnSelectTrigger data-testid="trigger" style="width: 160px; height: 36px">
					<brn-select-value placeholder="Pick one" />
				</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup" style="max-height: none; min-height: 100px">
					@for (option of options(); track $index) {
						<div brnSelectItem [value]="option" [attr.data-testid]="option">
							<span brnSelectItemText>{{ option }}</span>
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ReplacedOptionsHost {
	public readonly group = signal<'a' | 'b'>('a');
	public readonly value = signal<string | null>(null);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly resets = signal(true);
	public readonly options = computed(() => Array.from({ length: 80 }, (_, index) => `${this.group()}-${index}`));

	public replace(resets: boolean, opens: boolean): void {
		this.group.set('b');
		if (resets) this.value.set(null);
		if (opens) this.open.set(true);
	}

	public openChanged(open: boolean): void {
		if (this.open() !== undefined) this.open.set(open);
	}
}

async function render(setup: (host: ReplacedOptionsHost) => void): Promise<ComponentFixture<ReplacedOptionsHost>> {
	const fixture = TestBed.createComponent(ReplacedOptionsHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function chooseLateOption(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(accessible('listbox')).not.toBe(null);
	});
	await userEvent.click(get('a-70'));
	await until(fixture, () => {
		expect(accessible('listbox')).toBe(null);
	});
}

async function opensAtTheFirstOption(fixture: ComponentFixture<unknown>): Promise<void> {
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});
	await until(fixture, () => {
		expect(accessible('listbox')?.scrollTop).toBe(0);
	});
	const positioner = get('popup').closest('[data-brn-popover-positioner]');
	await until(fixture, () => {
		expect(get('b-0').getBoundingClientRect().top).toBeGreaterThanOrEqual(
			positioner?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY,
		);
	});
}

describe('<Select.Root /> aligned positioning after the options are replaced', () => {
	it('resets aligned positioning after controlled value reset and option replacement [sel-298]', async () => {
		const fixture = await render(() => undefined);
		await chooseLateOption(fixture);
		expect(fixture.componentInstance.value()).toBe('a-70');

		await userEvent.click(get('replace-options'));
		await settle(fixture);
		await userEvent.click(get('trigger'));

		await opensAtTheFirstOption(fixture);
	});

	it('resets aligned positioning when value reset, option replacement, and controlled open happen together [sel-299]', async () => {
		const fixture = await render((host) => host.open.set(false));
		await chooseLateOption(fixture);

		await userEvent.click(get('replace-options-and-open'));

		await opensAtTheFirstOption(fixture);
	});

	it('resets aligned positioning when a stale controlled value, option replacement, and controlled open happen together [sel-300]', async () => {
		const fixture = await render((host) => {
			host.open.set(false);
			host.resets.set(false);
		});
		await chooseLateOption(fixture);

		await userEvent.click(get('replace-options-and-open'));

		await opensAtTheFirstOption(fixture);
	});
});
