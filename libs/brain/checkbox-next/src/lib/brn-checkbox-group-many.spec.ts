import { ChangeDetectionStrategy, Component, type ElementRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCheckboxImports } from '../index';

const VALUES = Array.from({ length: 101 }, (_, index) => `v${index}`);

@Component({
	imports: [BrnCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #group brnCheckboxGroup [defaultValue]="[]" (valueChange)="changed($event)">
			@for (value of values; track value) {
				<brn-checkbox [value]="value" />
			}
		</div>
	`,
})
class ManyHost {
	public readonly values = VALUES;
	public readonly emitted: (readonly string[])[] = [];
	private readonly _group = viewChild.required<ElementRef<HTMLElement>>('group');

	public boxes(): HTMLElement[] {
		return Array.from(this._group().nativeElement.querySelectorAll<HTMLElement>('button[role="checkbox"]'));
	}

	protected changed(value: readonly string[]): void {
		this.emitted.push(value);
		if (this.emitted.length > 1) return;
		for (const box of this.boxes().slice(1)) box.click();
	}
}

describe('a group of 101 checkboxes', () => {
	it('checks the other 100 from the handler of the first change, and takes the next click', async () => {
		const fixture = TestBed.createComponent(ManyHost);
		await fixture.whenStable();
		const host = fixture.componentInstance;
		const [first] = host.boxes();
		first?.click();
		await fixture.whenStable();
		expect(host.emitted).toHaveLength(101);
		expect(host.emitted.at(-1)).toEqual(VALUES);
		expect(host.boxes().every((box) => box.getAttribute('aria-checked') === 'true')).toBe(true);
		first?.click();
		await fixture.whenStable();
		expect(host.emitted.at(-1)).toEqual(VALUES.slice(1));
	});
});
