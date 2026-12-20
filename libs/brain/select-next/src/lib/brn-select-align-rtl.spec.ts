import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

const RTL_FIXTURE_CSS = `
	.rtlFixtureRoot { width: 240px; margin-left: 100px; padding-top: 96px; direction: rtl; }
	.rtlFixtureTrigger {
		box-sizing: border-box; display: flex; justify-content: flex-end; height: 2.5rem; width: 160px;
		padding-inline-start: 28px; padding-inline-end: 12px; font-size: 1rem; line-height: 1.5rem; direction: rtl;
	}
	.rtlFixturePositioner, .rtlFixturePopup, .rtlFixtureItem { direction: rtl; }
	.rtlFixturePopup { box-sizing: border-box; min-width: var(--anchor-width); }
	.rtlFixturePopup[data-side='none'] { min-width: calc(var(--anchor-width) + 1rem); }
	.rtlFixtureList { padding-block: 0.25rem; max-height: var(--available-height); }
	.rtlFixtureItem {
		box-sizing: border-box; padding-block: 0.5rem; padding-inline-start: 1rem; padding-inline-end: 0.625rem;
		display: grid; gap: 0.5rem; align-items: center; grid-template-columns: 0.75rem 1fr;
	}
	[data-side='none'] .rtlFixtureItem { padding-inline-start: 3rem; }
	.rtlFixtureIndicator { grid-column: 1; }
	.rtlFixtureText { grid-column: 2; }
`;

const RTL_FIXTURE_OPTIONS = [
	{ value: 'first', label: 'الخيار الأول' },
	{ value: 'selected', label: 'الخيار المحدد' },
	{ value: 'third', label: 'الخيار الثالث' },
];

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #root dir="rtl" class="rtlFixtureRoot" style="min-height: 600px" [style.width]="anchored() ? '240px' : null">
			<div
				brnSelect
				defaultValue="selected"
				[open]="open()"
				(openChange)="open.set($event)"
				[sideOffset]="8"
				[anchor]="anchored() ? root : undefined"
			>
				<button brnSelectTrigger class="rtlFixtureTrigger">
					<brn-select-value data-testid="value" [placeholder]="'اختر'" />
				</button>
				<div
					brnSelectPopup
					*brnSelectPortal
					class="rtlFixturePopup"
					positionerClass="rtlFixturePositioner"
					data-testid="popup"
					dir="rtl"
				>
					<div brnSelectList class="rtlFixtureList">
						@for (option of options; track option.value) {
							<div brnSelectItem [value]="option.value" [label]="option.label" class="rtlFixtureItem">
								<span brnSelectItemIndicator class="rtlFixtureIndicator">✓</span>
								<span
									brnSelectItemText
									class="rtlFixtureText"
									[attr.data-testid]="option.value === 'selected' ? 'item-text' : null"
								>
									{{ option.label }}
								</span>
							</div>
						}
					</div>
				</div>
			</div>
		</div>
	`,
})
class RtlAlignmentHost {
	public readonly open = signal(false);
	public readonly anchored = signal(false);
	public readonly options = RTL_FIXTURE_OPTIONS;
}

describe('<Select.Popup /> aligned with the trigger in the docs-style rtl layout', () => {
	const sheet = document.createElement('style');

	beforeEach(() => {
		sheet.textContent = RTL_FIXTURE_CSS;
		document.head.append(sheet);
	});

	afterEach(() => {
		sheet.remove();
	});

	it('aligns the selected item with the trigger inline end on first open in the docs-style rtl layout [sel-136]', async () => {
		const fixture = TestBed.createComponent(RtlAlignmentHost);
		await settle(fixture);

		const combobox = document.querySelector<HTMLElement>('[role="combobox"]');
		if (combobox === null) throw new Error('Select rtl align spec: no combobox was rendered.');
		await userEvent.click(combobox);

		await until(fixture, () => {
			const positioner = get('popup').closest('[data-brn-popover-positioner]');
			expect(positioner?.getAttribute('data-side')).toBe('none');
		});
		await until(fixture, () => {
			const [value, text] = [get('value'), get('item-text')].map((element) => element.getBoundingClientRect());
			expect(Math.abs((value?.right ?? 0) - (text?.right ?? 0))).toBeLessThan(1);
		});
	});

	it('seeds anchor width from the custom anchor on first open [sel-137]', async () => {
		const fixture = TestBed.createComponent(RtlAlignmentHost);
		fixture.componentInstance.anchored.set(true);
		await settle(fixture);

		const combobox = document.querySelector<HTMLElement>('[role="combobox"]');
		if (combobox === null) throw new Error('Select rtl align spec: no combobox was rendered.');
		expect(combobox.getBoundingClientRect().width).toBe(160);
		await userEvent.click(combobox);

		const positioner = (): HTMLElement | null => get('popup').closest<HTMLElement>('[data-brn-popover-positioner]');
		await until(fixture, () => {
			expect(positioner()?.getAttribute('data-side')).toBe('none');
		});
		await until(fixture, () => {
			expect(positioner()?.style.getPropertyValue('--anchor-width')).toBe('240px');
		});
	});
});
