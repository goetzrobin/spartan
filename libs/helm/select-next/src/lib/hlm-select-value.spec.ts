import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnSelectValue } from '@spartan-ng/brain/select-next';
import { HlmSelectImports } from '../index';

interface Method {
	readonly name: string;
	readonly price: string;
}

@Component({
	imports: [HlmSelectImports, BrnSelectValue],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-select [value]="method()">
			<button hlmSelectTrigger>
				<hlm-select-value data-testid="object">
					<brn-select-value #selected="brnSelectValue">
						@if (methodOf(selected.value()); as method) {
							<span>{{ method.name }}</span>
							<span class="text-xs">({{ method.price }})</span>
						} @else {
							Select a shipping method
						}
					</brn-select-value>
				</hlm-select-value>
			</button>
		</hlm-select>
		<hlm-select multiple [value]="fruits()">
			<button hlmSelectTrigger>
				<hlm-select-value data-testid="list">
					<brn-select-value #chosen="brnSelectValue">
						@if (listOf(chosen.value()); as fruits) {
							{{ fruits[0] ?? 'Select fruits' }}
							@if (fruits.length > 1) {
								(+{{ fruits.length - 1 }} more)
							}
						}
					</brn-select-value>
				</hlm-select-value>
			</button>
		</hlm-select>
	`,
})
class ContentHost {
	public readonly method = signal<Method | null>(null);
	public readonly fruits = signal<readonly string[]>([]);

	public methodOf(value: unknown): Method | null {
		return value === this.method() ? this.method() : null;
	}

	public listOf(value: unknown): readonly unknown[] {
		return Array.isArray(value) ? value : [];
	}
}

function text(id: string): string {
	const element = document.querySelector(`[data-testid="${id}"]`);
	return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
}

describe('HlmSelectValue with content of its own', () => {
	it('shows the content in place of the label and the placeholder', async () => {
		const fixture = TestBed.createComponent(ContentHost);
		await settle(fixture);
		expect(text('object')).toBe('Select a shipping method');

		fixture.componentInstance.method.set({ name: 'Express', price: '$9.99' });
		await settle(fixture);

		expect(text('object')).toBe('Express($9.99)');
		expect(document.querySelectorAll('[data-testid="object"] brn-select-value')).toHaveLength(1);
	});

	it('gives the content of a multiple select the list of values', async () => {
		const fixture = TestBed.createComponent(ContentHost);
		await settle(fixture);
		expect(text('list')).toBe('Select fruits');

		fixture.componentInstance.fruits.set(['Apple', 'Banana', 'Grapes']);
		await settle(fixture);

		expect(text('list')).toBe('Apple (+2 more)');
	});
});
