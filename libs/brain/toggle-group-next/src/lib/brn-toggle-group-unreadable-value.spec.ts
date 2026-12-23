import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BrnToggle } from '@spartan-ng/brain/toggle-next';
import { BrnToggleGroup, BrnToggleGroupImports } from '../index';

interface Fruit {
	readonly id: string;
}

type Broken = readonly (Fruit | null)[];

const apple: Fruit = { id: 'apple' };

@Component({
	selector: 'brn-test-fruits',
	imports: [...BrnToggleGroupImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToggleGroup [compareWith]="sameFruit">
			<button brnToggle [value]="apple" [formControl]="pressed">Apple</button>
		</div>
	`,
})
class TestFruits {
	public readonly apple = apple;
	public readonly pressed = new FormControl(false, { nonNullable: true });
	public readonly group = viewChild.required<BrnToggleGroup<Fruit | null>>(BrnToggleGroup);
	public readonly toggle = viewChild.required(BrnToggle);

	public sameFruit(a: Fruit | null, b: Fruit | null): boolean {
		if (a === null || b === null) throw new Error('fruit is missing');
		return a.id === b.id;
	}
}

describe('BrnToggle when the value of its group cannot be compared for a moment', () => {
	const unreadable: Broken = [null];

	async function pressOnce(brokenBy: 'the form' | 'a pressedChange handler', disables = false) {
		const fixture = TestBed.createComponent(TestFruits);
		await fixture.whenStable();
		const { group, toggle, pressed } = fixture.componentInstance;
		const emitted: boolean[] = [];
		const ran: string[] = [];
		const broken = (): void => {
			if (ran.length > 0) return;
			ran.push(brokenBy);
			group().setValue(unreadable);
		};
		toggle().pressedChange.subscribe((value) => {
			emitted.push(value);
			if (brokenBy === 'a pressedChange handler') broken();
		});
		pressed.valueChanges.subscribe(() => {
			if (brokenBy === 'the form') broken();
			if (disables) pressed.disable({ emitEvent: false });
		});
		const button = (fixture.nativeElement as HTMLElement).querySelector('button');
		button?.click();
		expect(ran).toEqual([brokenBy]);
		return { fixture, group: group(), pressed, button, emitted };
	}

	it.each(['the form', 'a pressedChange handler'] as const)(
		'takes the next press once the value is readable again (broken by %s)',
		async (brokenBy) => {
			const { fixture, group, button, emitted } = await pressOnce(brokenBy);
			group.setValue([]);
			await fixture.whenStable();
			expect(button).toHaveAttribute('aria-pressed', 'false');
			emitted.length = 0;
			button?.click();
			await fixture.whenStable();
			expect(emitted).toEqual([true]);
			expect(button).toHaveAttribute('aria-pressed', 'true');
		},
	);

	it.each(['the form', 'a pressedChange handler'] as const)(
		'takes the next press once its own form, which disabled it meanwhile, enables it again (broken by %s)',
		async (brokenBy) => {
			const { fixture, group, pressed, button, emitted } = await pressOnce(brokenBy, true);
			group.setValue([]);
			await fixture.whenStable();
			expect(button).toHaveAttribute('data-disabled');
			pressed.enable({ emitEvent: false });
			await fixture.whenStable();
			expect(button).not.toHaveAttribute('data-disabled');
			emitted.length = 0;
			button?.click();
			await fixture.whenStable();
			expect(emitted).toEqual([true]);
			expect(button).toHaveAttribute('aria-pressed', 'true');
		},
	);

	async function renderFruits() {
		const fixture = TestBed.createComponent(TestFruits);
		await fixture.whenStable();
		const { group, toggle, pressed } = fixture.componentInstance;
		const button = (fixture.nativeElement as HTMLElement).querySelector('button');
		return { fixture, group: group(), toggle: toggle(), pressed, button };
	}

	it('is disabled when its own form disables it meanwhile', async () => {
		const { fixture, group, pressed, button } = await renderFruits();
		group.setValue(unreadable);
		expect(() => {
			pressed.disable();
		}).toThrow('fruit is missing');
		group.setValue([]);
		await fixture.whenStable();
		expect(button).toHaveAttribute('data-disabled');
	});

	it('is disabled when its own form disables it in the pressedChange handler that broke the group', async () => {
		const { fixture, group, toggle, pressed, button } = await renderFruits();
		const emitted: boolean[] = [];
		toggle.pressedChange.subscribe((value) => {
			emitted.push(value);
			if (emitted.length > 1) return;
			group.setValue(unreadable);
			pressed.disable();
		});
		expect(() => {
			toggle.toggle();
		}).toThrow('fruit is missing');
		expect(emitted).toEqual([true]);
		group.setValue([]);
		await fixture.whenStable();
		expect(button).toHaveAttribute('data-disabled');
	});
});
