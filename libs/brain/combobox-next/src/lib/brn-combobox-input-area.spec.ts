import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField [disabled]="fieldDisabled()">
			<div
				brnCombobox
				multiple
				[defaultValue]="['apple']"
				[disabled]="disabled()"
				[readOnly]="readOnly()"
				[openOnInputClick]="openOnInputClick()"
			>
				<div brnComboboxChips data-testid="chips">
					<div brnComboboxChip data-testid="chip">
						apple
						<button brnComboboxChipRemove data-testid="remove">×</button>
					</div>
					<input brnComboboxInput data-testid="input" />
				</div>
				<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
					<div brnComboboxList>
						<div brnComboboxItem value="apple">apple</div>
						<div brnComboboxItem value="banana">banana</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ChipsAreaHost {
	public readonly disabled = signal(false);
	public readonly fieldDisabled = signal(false);
	public readonly readOnly = signal(false);
	public readonly openOnInputClick = signal(true);
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [defaultValue]="['apple']">
			<div brnComboboxChips data-testid="chips">
				<div brnComboboxChip data-testid="chip">apple</div>
			</div>
			<button brnComboboxTrigger>Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxList>
					<div brnComboboxItem value="apple">apple</div>
					<div brnComboboxItem value="banana">banana</div>
				</div>
			</div>
		</div>
	`,
})
class ChipsInPopupInputHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [defaultValue]="['apple']" [disabled]="disabled()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxChips>
				<div brnComboboxChip data-testid="chip">apple</div>
			</div>
		</div>
	`,
})
class ChipsBesideInputHost {
	public readonly disabled = signal(false);
}

describe('BrnComboboxChips press', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount<T>(host: new (...args: never[]) => T, setup: (host: T) => void = () => undefined) {
		const created = TestBed.createComponent(host);
		fixture = created;
		setup(created.componentInstance);
		await settle(fixture);
	}

	function mouseDown(element: HTMLElement): MouseEvent {
		const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
		element.dispatchEvent(event);
		fixture.detectChanges();
		return event;
	}

	it('focuses the input when clicking anywhere in the Chips area [cbx-42]', async () => {
		await mount(ChipsAreaHost);
		expect(document.activeElement).not.toBe(input());
		mouseDown(get('chips'));
		expect(document.activeElement).toBe(input());
		input().blur();
		expect(document.activeElement).not.toBe(input());
		mouseDown(get('chip'));
		expect(document.activeElement).toBe(input());
	});

	it('does not treat chip remove presses as chips-area presses [cbx-47]', async () => {
		await mount(ChipsAreaHost);
		const event = mouseDown(get('remove'));
		await settle(fixture);
		expect(event.defaultPrevented).toBe(true);
		expect(find('popup')).toBeNull();
	});

	it('does not focus or open when disabled by Field.Root [cbx-48]', async () => {
		await mount(ChipsAreaHost, (host) => host.fieldDisabled.set(true));
		mouseDown(get('chips'));
		await settle(fixture);
		expect(document.activeElement).not.toBe(input());
		expect(find('popup')).toBeNull();
	});

	it('focuses the input and opens when readOnly [cbx-49]', async () => {
		await mount(ChipsAreaHost, (host) => host.readOnly.set(true));
		mouseDown(get('chips'));
		expect(document.activeElement).toBe(input());
		await until(fixture, () => {
			expect(find('popup')).not.toBeNull();
		});
	});

	it('opens and focuses an input rendered inside the popup when the chips area is pressed [cbx-50]', async () => {
		await mount(ChipsInPopupInputHost);
		await userEvent.click(get('chips'));
		await until(fixture, () => {
			expect(find('popup')).not.toBeNull();
			expect(document.activeElement).toBe(input());
		});
	});

	it('clears the highlighted chip when the popup opens [cbx-51]', async () => {
		await mount(ChipsAreaHost);
		input().focus();
		input().setSelectionRange(0, 0);
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip'));
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(find('popup')).not.toBeNull();
		});
		input().focus();
		input().setSelectionRange(0, 0);
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip'));
	});

	it('should prevent mouse interactions when disabled [cbx-22]', async () => {
		await mount(ChipsBesideInputHost, (host) => host.disabled.set(true));
		await userEvent.click(get('chip'));
		expect(document.activeElement).not.toBe(input());
	});

	it('should prevent focus when disabled [cbx-23]', async () => {
		await mount(ChipsBesideInputHost, (host) => host.disabled.set(true));
		await userEvent.click(get('chip'));
		expect(document.activeElement).not.toBe(get('chip'));
	});

	it('moves focus to the input when a chip is pressed while readOnly [cbx-27]', async () => {
		await mount(ChipsAreaHost, (host) => host.readOnly.set(true));
		await userEvent.click(get('chip'));
		expect(document.activeElement).toBe(input());
	});

	it('should focus input on mouse down when enabled [cbx-39]', async () => {
		await mount(ChipsBesideInputHost);
		await userEvent.click(get('chip'));
		expect(document.activeElement).toBe(input());
	});
});
