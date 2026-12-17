import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BrnToggle } from '@spartan-ng/brain/toggle-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnToggleGroup } from './brn-toggle-group';
import { provideBrnToggleGroupConfig } from './brn-toggle-group-config';

const imports = [BrnToggleGroup, BrnToggle];

const TWO = `
	<button data-testid="toggle-item-1" brnToggle value="option-1">1</button>
	<button data-testid="toggle-item-2" brnToggle value="option-2">2</button>
`;
const THREE = `${TWO}<button data-testid="toggle-item-3" brnToggle value="option-3">3</button>`;

function item(index: number): HTMLElement {
	return screen.getByTestId(`toggle-item-${index}`);
}

function key(target: HTMLElement, name: string): void {
	fireEvent.keyDown(target, { key: name, code: name });
}

@Component({
	selector: 'brn-test-segmented',
	providers: [provideBrnToggleGroupConfig({ multiple: false, nullable: false })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnToggleGroup],
	template: '<ng-content />',
})
class Segmented {}

@Component({
	selector: 'brn-test-multi-toggle',
	providers: [provideBrnToggleGroupConfig({ multiple: true })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnToggleGroup],
	template: '<ng-content />',
})
class MultiToggle {}

@Component({
	selector: 'brn-test-hoisted',
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnToggleGroup],
	template: '<ng-content />',
})
class Hoisted {}

describe('BrnToggleGroup: ng-primitives', () => {
	describe('config', () => {
		it('should keep exactly one item selected when configured as single without deselection [ngtgg-4]', async () => {
			const onValueChange = vi.fn();
			await render(`<brn-test-segmented (valueChange)="onValueChange($event)">${TWO}</brn-test-segmented>`, {
				imports: [Segmented, BrnToggle],
				componentProperties: { onValueChange },
			});
			const a = item(1);
			const b = item(2);

			fireEvent.click(a);
			expect(a).toHaveAttribute('data-pressed');
			expect(onValueChange).toHaveBeenLastCalledWith(['option-1']);

			fireEvent.click(a);
			expect(a).toHaveAttribute('data-pressed');
			expect(onValueChange).toHaveBeenCalledTimes(1);

			fireEvent.click(b);
			expect(b).toHaveAttribute('data-pressed');
			expect(a).not.toHaveAttribute('data-pressed');
			expect(onValueChange).toHaveBeenLastCalledWith(['option-2']);
		});

		it('should allow several selected items when configured as multiple [ngtgg-5]', async () => {
			await render(`<brn-test-multi-toggle>${TWO}</brn-test-multi-toggle>`, { imports: [MultiToggle, BrnToggle] });
			fireEvent.click(item(1));
			fireEvent.click(item(2));
			expect(item(1)).toHaveAttribute('data-pressed');
			expect(item(2)).toHaveAttribute('data-pressed');
		});

		it('should not select an individually disabled item [ngtgg-6]', async () => {
			const onValueChange = vi.fn();
			await render(
				`<brn-test-segmented (valueChange)="onValueChange($event)">
					<button data-testid="toggle-item-1" brnToggle value="a">A</button>
					<button data-testid="toggle-item-2" brnToggle value="b" disabled>B</button>
				</brn-test-segmented>`,
				{ imports: [Segmented, BrnToggle], componentProperties: { onValueChange } },
			);
			const b = item(2);
			fireEvent.click(b);
			expect(b).toHaveAttribute('data-disabled');
			expect(b).not.toHaveAttribute('data-pressed');
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it('an input of the group wins over the config', async () => {
			await render(`<div brnToggleGroup [nullable]="true" [multiple]="false">${TWO}</div>`, {
				imports,
				providers: [provideBrnToggleGroupConfig({ nullable: false, multiple: true })],
			});
			fireEvent.click(item(1));
			fireEvent.click(item(2));
			expect(item(1)).not.toHaveAttribute('data-pressed');
			fireEvent.click(item(2));
			expect(item(2)).not.toHaveAttribute('data-pressed');
		});
	});

	it('should set the default orientation [ngtgg-13]', async () => {
		await render(`<div brnToggleGroup>${TWO}</div>`, { imports });
		expect(screen.getByRole('group')).toHaveAttribute('data-orientation', 'horizontal');
	});

	it('should set the orientation to vertical [ngtgg-14]', async () => {
		await render(`<div brnToggleGroup orientation="vertical">${TWO}</div>`, { imports });
		expect(screen.getByRole('group')).toHaveAttribute('data-orientation', 'vertical');
	});

	describe('Single', () => {
		it('should have the expected defaults [ngtgg-15]', async () => {
			await render(`<div brnToggleGroup>${TWO}</div>`, { imports });
			const group = screen.getByRole('group');
			expect(group).not.toHaveAttribute('data-multiple');
			expect(group).toHaveAttribute('data-orientation', 'horizontal');
		});

		it('should expose radio semantics on items [ngtgg-16]', async () => {
			await render(`<div brnToggleGroup>${TWO}</div>`, { imports });
			expect(item(1)).not.toHaveAttribute('role');
			expect(item(1)).not.toHaveAttribute('aria-checked');
			expect(item(1)).toHaveAttribute('aria-pressed', 'false');

			fireEvent.click(item(1));
			expect(item(1)).toHaveAttribute('aria-pressed', 'true');
			expect(item(1)).not.toHaveAttribute('aria-checked');
			expect(item(2)).toHaveAttribute('aria-pressed', 'false');
		});

		it('should allow deselection [ngtgg-17]', async () => {
			await render(`<div brnToggleGroup nullable="true">${TWO}</div>`, { imports });
			fireEvent.click(item(1));
			expect(item(1)).toHaveAttribute('data-pressed');
			fireEvent.click(item(1));
			expect(item(1)).not.toHaveAttribute('data-pressed');
		});

		it('should not allow deselection when disabled [ngtgg-18]', async () => {
			await render(`<div brnToggleGroup nullable="false">${TWO}</div>`, { imports });
			fireEvent.click(item(1));
			expect(item(1)).toHaveAttribute('data-pressed');
			fireEvent.click(item(1));
			expect(item(1)).toHaveAttribute('data-pressed');
		});

		it('should emit valueChange on selection [ngtgg-19]', async () => {
			const onValueChange = vi.fn();
			await render(`<div brnToggleGroup (valueChange)="onValueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { onValueChange },
			});
			fireEvent.click(item(1));
			expect(onValueChange).toHaveBeenLastCalledWith(['option-1']);
			fireEvent.click(item(1));
			expect(onValueChange).toHaveBeenLastCalledWith([]);
			expect(onValueChange).toHaveBeenCalledTimes(2);
		});

		it('should not allow selection when disabled [ngtgg-20]', async () => {
			await render(`<div brnToggleGroup disabled="true">${TWO}</div>`, { imports });
			fireEvent.click(item(1));
			expect(item(1)).not.toHaveAttribute('data-pressed');
		});
	});

	describe('Multiple', () => {
		it('multiple: should have the expected defaults [ngtgg-21]', async () => {
			await render(`<div brnToggleGroup multiple>${TWO}</div>`, { imports });
			const group = screen.getByRole('group');
			expect(group).toHaveAttribute('data-multiple', '');
			expect(group).toHaveAttribute('data-orientation', 'horizontal');
		});

		it('should expose toggle button semantics on items [ngtgg-22]', async () => {
			await render(`<div brnToggleGroup multiple>${TWO}</div>`, { imports });
			expect(item(1)).not.toHaveAttribute('role');
			expect(item(1)).not.toHaveAttribute('aria-checked');
			expect(item(1)).toHaveAttribute('aria-pressed', 'false');

			fireEvent.click(item(1));
			fireEvent.click(item(2));
			expect(item(1)).toHaveAttribute('aria-pressed', 'true');
			expect(item(2)).toHaveAttribute('aria-pressed', 'true');
			expect(item(1)).not.toHaveAttribute('role');
			expect(item(1)).not.toHaveAttribute('aria-checked');
		});

		it('should allow multiple selections [ngtgg-23]', async () => {
			await render(`<div brnToggleGroup multiple>${TWO}</div>`, { imports });
			fireEvent.click(item(1));
			expect(item(1)).toHaveAttribute('data-pressed');
			fireEvent.click(item(2));
			expect(item(2)).toHaveAttribute('data-pressed');
			expect(item(1)).toHaveAttribute('data-pressed');
		});

		it('should allow deselection of individual items [ngtgg-24]', async () => {
			await render(`<div brnToggleGroup multiple>${TWO}</div>`, { imports });
			fireEvent.click(item(1));
			expect(item(1)).toHaveAttribute('data-pressed');
			fireEvent.click(item(1));
			expect(item(1)).not.toHaveAttribute('data-pressed');
		});

		it('multiple: should emit valueChange on selection [ngtgg-25]', async () => {
			const onValueChange = vi.fn();
			await render(`<div brnToggleGroup multiple (valueChange)="onValueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { onValueChange },
			});
			fireEvent.click(item(1));
			expect(onValueChange).toHaveBeenLastCalledWith(['option-1']);
			fireEvent.click(item(2));
			expect(onValueChange).toHaveBeenLastCalledWith(['option-1', 'option-2']);
			fireEvent.click(item(1));
			expect(onValueChange).toHaveBeenLastCalledWith(['option-2']);
		});

		it('multiple: should not allow selection when disabled [ngtgg-26]', async () => {
			await render(`<div brnToggleGroup multiple disabled="true">${TWO}</div>`, { imports });
			fireEvent.click(item(1));
			expect(item(1)).not.toHaveAttribute('data-pressed');
		});
	});

	describe('defaultValue (uncontrolled)', () => {
		it('should initialize with empty array when no defaultValue is provided [ngtgg-27]', async () => {
			await render(
				`<div brnToggleGroup #group="brnToggleGroup" [attr.data-count]="group.value().length">${TWO}</div>`,
				{
					imports,
				},
			);
			expect(item(1)).not.toHaveAttribute('data-pressed');
			expect(item(2)).not.toHaveAttribute('data-pressed');
			expect(screen.getByRole('group')).toHaveAttribute('data-count', '0');
		});

		it('should initialize with defaultValue when provided [ngtgg-28]', async () => {
			await render(`<div brnToggleGroup [defaultValue]="['option-1']">${TWO}</div>`, { imports });
			expect(item(1)).toHaveAttribute('data-pressed');
			expect(item(2)).not.toHaveAttribute('data-pressed');
		});

		it('should toggle from defaultValue state on click [ngtgg-29]', async () => {
			const onValueChange = vi.fn();
			await render(
				`<div brnToggleGroup [defaultValue]="['option-1']" (valueChange)="onValueChange($event)">${TWO}</div>`,
				{ imports, componentProperties: { onValueChange } },
			);
			expect(item(1)).toHaveAttribute('data-pressed');
			fireEvent.click(item(2));
			expect(onValueChange).toHaveBeenCalledWith(['option-2']);
			expect(item(1)).not.toHaveAttribute('data-pressed');
			expect(item(2)).toHaveAttribute('data-pressed');
		});

		it('should not reset internal state when defaultValue changes after user interaction [ngtgg-30]', async () => {
			const { rerender } = await render(`<div brnToggleGroup [defaultValue]="defaultValue">${TWO}</div>`, {
				imports,
				componentProperties: { defaultValue: ['option-1'] },
			});
			expect(item(1)).toHaveAttribute('data-pressed');
			fireEvent.click(item(2));
			expect(item(2)).toHaveAttribute('data-pressed');
			expect(item(1)).not.toHaveAttribute('data-pressed');

			await rerender({ componentProperties: { defaultValue: ['option-1'] } });
			expect(item(2)).toHaveAttribute('data-pressed');
			expect(item(1)).not.toHaveAttribute('data-pressed');
		});

		it('should use controlled value over defaultValue when both provided [ngtgg-31]', async () => {
			await render(`<div brnToggleGroup [value]="['option-2']" [defaultValue]="['option-1']">${TWO}</div>`, {
				imports,
			});
			expect(item(1)).not.toHaveAttribute('data-pressed');
			expect(item(2)).toHaveAttribute('data-pressed');
		});

		it('should toggle on click with no defaultValue and no value binding [ngtgg-32]', async () => {
			const onValueChange = vi.fn();
			await render(`<div brnToggleGroup (valueChange)="onValueChange($event)">${TWO}</div>`, {
				imports,
				componentProperties: { onValueChange },
			});
			fireEvent.click(item(1));
			expect(onValueChange).toHaveBeenLastCalledWith(['option-1']);
			expect(item(1)).toHaveAttribute('data-pressed');
			fireEvent.click(item(1));
			expect(onValueChange).toHaveBeenLastCalledWith([]);
			expect(item(1)).not.toHaveAttribute('data-pressed');
		});
	});

	describe('controlled mode', () => {
		it('should reflect controlled value binding [ngtgg-33]', async () => {
			await render(`<div brnToggleGroup [value]="['option-1']">${TWO}</div>`, { imports });
			expect(item(1)).toHaveAttribute('data-pressed');
			expect(item(2)).not.toHaveAttribute('data-pressed');
		});

		it('should update the DOM when controlled value changes via two-way binding on click [ngtgg-34]', async () => {
			const { fixture } = await render(`<div brnToggleGroup [(value)]="value">${TWO}</div>`, {
				imports,
				componentProperties: { value: [] as string[] },
			});
			fireEvent.click(item(1));
			await fixture.whenStable();
			expect(item(1)).toHaveAttribute('data-pressed');
			fireEvent.click(item(1));
			await fixture.whenStable();
			expect(item(1)).not.toHaveAttribute('data-pressed');
		});

		it('should emit valueChange on click but not update DOM without parent updating binding [ngtgg-35]', async () => {
			const onValueChange = vi.fn();
			const { fixture } = await render(
				`<div brnToggleGroup [value]="value" (valueChange)="onValueChange($event)">${TWO}</div>`,
				{ imports, componentProperties: { value: [] as string[], onValueChange } },
			);
			fireEvent.click(item(1));
			await fixture.whenStable();
			expect(onValueChange).toHaveBeenCalledWith(['option-1']);
			expect(item(1)).not.toHaveAttribute('data-pressed');
		});
	});

	describe('Focus Management', () => {
		it('should allow focus wrapping by default [ngtgg-36]', async () => {
			await render(`<div brnToggleGroup>${THREE}</div>`, { imports });
			item(1).focus();
			expect(document.activeElement).toBe(item(1));
			key(item(1), 'ArrowRight');
			expect(document.activeElement).toBe(item(2));
			key(item(2), 'ArrowRight');
			expect(document.activeElement).toBe(item(3));
			key(item(3), 'ArrowRight');
			expect(document.activeElement).toBe(item(1));
		});

		it('should allow reverse focus wrapping by default [ngtgg-37]', async () => {
			await render(`<div brnToggleGroup>${THREE}</div>`, { imports });
			item(1).focus();
			key(item(1), 'ArrowLeft');
			expect(document.activeElement).toBe(item(3));
			key(item(3), 'ArrowLeft');
			expect(document.activeElement).toBe(item(2));
			key(item(2), 'ArrowLeft');
			expect(document.activeElement).toBe(item(1));
		});

		it('should not wrap focus when wrap is disabled [ngtgg-38]', async () => {
			await render(`<div brnToggleGroup loopFocus="false">${THREE}</div>`, { imports });
			item(1).focus();
			key(item(1), 'ArrowRight');
			key(item(2), 'ArrowRight');
			expect(document.activeElement).toBe(item(3));
			key(item(3), 'ArrowRight');
			expect(document.activeElement).toBe(item(3));
			key(item(3), 'ArrowLeft');
			key(item(2), 'ArrowLeft');
			expect(document.activeElement).toBe(item(1));
			key(item(1), 'ArrowLeft');
			expect(document.activeElement).toBe(item(1));
		});

		it('should handle focus wrapping in vertical orientation [ngtgg-39]', async () => {
			await render(`<div brnToggleGroup orientation="vertical">${THREE}</div>`, { imports });
			item(1).focus();
			key(item(1), 'ArrowDown');
			key(item(2), 'ArrowDown');
			expect(document.activeElement).toBe(item(3));
			key(item(3), 'ArrowDown');
			expect(document.activeElement).toBe(item(1));
			key(item(1), 'ArrowUp');
			expect(document.activeElement).toBe(item(3));
		});

		it('should not wrap focus in vertical orientation when wrap is disabled [ngtgg-40]', async () => {
			await render(`<div brnToggleGroup orientation="vertical" [loopFocus]="false">${THREE}</div>`, { imports });
			item(1).focus();
			key(item(1), 'ArrowDown');
			key(item(2), 'ArrowDown');
			expect(document.activeElement).toBe(item(3));
			key(item(3), 'ArrowDown');
			expect(document.activeElement).toBe(item(3));
			key(item(3), 'ArrowUp');
			key(item(2), 'ArrowUp');
			expect(document.activeElement).toBe(item(1));
			key(item(1), 'ArrowUp');
			expect(document.activeElement).toBe(item(1));
		});

		it('should respect wrap setting in multiple type toggle group [ngtgg-41]', async () => {
			await render(`<div brnToggleGroup multiple [loopFocus]="false">${THREE}</div>`, { imports });
			item(1).focus();
			key(item(1), 'ArrowRight');
			key(item(2), 'ArrowRight');
			expect(document.activeElement).toBe(item(3));
			key(item(3), 'ArrowRight');
			expect(document.activeElement).toBe(item(3));
		});

		it('should disable keyboard navigation when toggle group is disabled [ngtgg-42]', async () => {
			await render(`<button data-testid="before">before</button><div brnToggleGroup disabled="true">${THREE}</div>`, {
				imports,
			});
			const before = screen.getByTestId('before');
			before.focus();
			item(1).focus();
			expect(document.activeElement).toBe(before);
			key(item(1), 'ArrowRight');
			expect(document.activeElement).toBe(before);
			key(item(1), 'ArrowLeft');
			expect(document.activeElement).toBe(before);
			for (const index of [1, 2, 3]) expect(item(index)).toBeDisabled();
		});

		it('should disable keyboard navigation when disabled programmatically via setDisabled [ngtgg-43]', async () => {
			const formControl = new FormControl<string[]>([]);
			const { fixture } = await render(`<div brnToggleGroup [formControl]="formControl">${TWO}</div>`, {
				imports: [...imports, ReactiveFormsModule],
				componentProperties: { formControl },
			});
			item(1).focus();
			expect(document.activeElement).toBe(item(1));

			formControl.disable();
			await fixture.whenStable();
			key(item(1), 'ArrowRight');
			expect(item(2)).not.toHaveFocus();
			expect(item(2)).toBeDisabled();

			formControl.enable();
			await fixture.whenStable();
			item(1).focus();
			key(item(1), 'ArrowRight');
			expect(item(2)).toHaveFocus();
		});
	});

	describe('disabled items', () => {
		it('should mark every item disabled when the group is disabled [ngtgg-44]', async () => {
			await render(`<div brnToggleGroup disabled="true">${TWO}</div>`, { imports });
			for (const index of [1, 2]) {
				expect(item(index)).toHaveAttribute('data-disabled', '');
				expect(item(index)).toHaveAttribute('aria-disabled', 'true');
			}
		});

		it('should follow the group disabled state as it changes [ngtgg-45]', async () => {
			const { rerender } = await render(`<div brnToggleGroup [disabled]="disabled">${TWO}</div>`, {
				imports,
				componentProperties: { disabled: false },
			});
			expect(item(1)).not.toHaveAttribute('data-disabled');
			expect(item(1)).toHaveAttribute('aria-disabled', 'false');

			await rerender({ componentProperties: { disabled: true } });
			expect(item(1)).toHaveAttribute('data-disabled', '');
			expect(item(1)).toHaveAttribute('aria-disabled', 'true');

			await rerender({ componentProperties: { disabled: false } });
			expect(item(1)).not.toHaveAttribute('data-disabled');
		});

		it('should keep an item disabled when only the item is disabled [ngtgg-46]', async () => {
			await render(
				`<div brnToggleGroup>
					<button data-testid="toggle-item-1" brnToggle value="option-1">1</button>
					<button data-testid="toggle-item-2" brnToggle value="option-2" disabled="true">2</button>
				</div>`,
				{ imports },
			);
			expect(item(1)).not.toHaveAttribute('data-disabled');
			expect(item(2)).toHaveAttribute('data-disabled', '');
		});

		it('arrow keys skip an item that is disabled on its own', async () => {
			await render(
				`<div brnToggleGroup>
					<button data-testid="toggle-item-1" brnToggle value="option-1">1</button>
					<button data-testid="toggle-item-2" brnToggle value="option-2" disabled>2</button>
					<button data-testid="toggle-item-3" brnToggle value="option-3">3</button>
				</div>`,
				{ imports },
			);
			item(1).focus();
			key(item(1), 'ArrowRight');
			expect(document.activeElement).toBe(item(3));
			key(item(3), 'ArrowLeft');
			expect(document.activeElement).toBe(item(1));
		});
	});

	describe('state hoisting with projected content', () => {
		it('should not throw when items are projected into a hoisted toggle group [ngtgg-47]', async () => {
			await expect(
				render(`<brn-test-hoisted>${TWO}</brn-test-hoisted>`, { imports: [Hoisted, BrnToggle] }),
			).resolves.toBeDefined();
			expect(screen.getByRole('group')).toContainElement(item(1));
		});

		it('should navigate with arrow keys when items are projected into a hoisted toggle group [ngtgg-48]', async () => {
			await render(`<brn-test-hoisted>${THREE}</brn-test-hoisted>`, { imports: [Hoisted, BrnToggle] });
			item(1).focus();
			expect(document.activeElement).toBe(item(1));
			key(item(1), 'ArrowRight');
			expect(document.activeElement).toBe(item(2));
			key(item(2), 'ArrowRight');
			expect(document.activeElement).toBe(item(3));
			key(item(3), 'ArrowRight');
			expect(document.activeElement).toBe(item(1));
		});

		it('should toggle selection when clicking projected items [ngtgg-49]', async () => {
			await render(`<brn-test-hoisted>${TWO}</brn-test-hoisted>`, { imports: [Hoisted, BrnToggle] });
			fireEvent.click(item(1));
			expect(item(1)).toHaveAttribute('data-pressed');
		});
	});

	describe('compareWith (non-string values)', () => {
		it('supports numeric values [ngtgg-50]', async () => {
			const onValueChange = vi.fn();
			await render(
				`<div brnToggleGroup (valueChange)="onValueChange($event)">
					<button data-testid="toggle-item-1" brnToggle [value]="1">1</button>
					<button data-testid="toggle-item-2" brnToggle [value]="2">2</button>
				</div>`,
				{ imports, componentProperties: { onValueChange } },
			);
			fireEvent.click(item(1));
			expect(onValueChange).toHaveBeenCalledWith([1]);
			expect(item(1)).toHaveAttribute('data-pressed');
		});

		it('selects by value equality when the default value is a different object instance [ngtgg-51]', async () => {
			await render(
				`<div brnToggleGroup [compareWith]="compareById" [defaultValue]="[{ id: 1 }]">
					<button data-testid="toggle-item-1" brnToggle [value]="{ id: 1 }">1</button>
					<button data-testid="toggle-item-2" brnToggle [value]="{ id: 2 }">2</button>
				</div>`,
				{
					imports,
					componentProperties: { compareById: (a: { id: number }, b: { id: number }) => a.id === b.id },
				},
			);
			expect(item(1)).toHaveAttribute('data-pressed');
			expect(item(2)).not.toHaveAttribute('data-pressed');
		});

		it('toggles recreated object instances off via compareWith [ngtgg-52]', async () => {
			const { fixture } = await render(
				`<div brnToggleGroup multiple nullable="true" [compareWith]="compareById">
					<button data-testid="toggle-item-1" brnToggle [value]="{ id: 1 }">1</button>
					<button data-testid="toggle-item-2" brnToggle [value]="{ id: 2 }">2</button>
				</div>`,
				{
					imports,
					componentProperties: { compareById: (a: { id: number }, b: { id: number }) => a.id === b.id },
				},
			);
			fireEvent.click(item(1));
			await fixture.whenStable();
			expect(item(1)).toHaveAttribute('data-pressed');
			fireEvent.click(item(1));
			await fixture.whenStable();
			expect(item(1)).not.toHaveAttribute('data-pressed');
		});
	});
});
