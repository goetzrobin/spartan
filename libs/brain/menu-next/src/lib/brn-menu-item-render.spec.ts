import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { focused, get, settle } from './brn-menu-testing.test';

type PerfKind = 'item' | 'checkbox' | 'radio';

@Component({
	selector: 'brn-menu-perf-row',
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		{{ rendered() }}
		@switch (kind()) {
			@case ('item') {
				<div brnMenuItem [attr.data-testid]="'row-' + index()">Item {{ index() }}</div>
			}
			@case ('checkbox') {
				<div brnMenuCheckboxItem [attr.data-testid]="'row-' + index()">Item {{ index() }}</div>
			}
			@case ('radio') {
				<div brnMenuRadioItem [value]="index()" [attr.data-testid]="'row-' + index()">Item {{ index() }}</div>
			}
		}
	`,
})
class PerfRow {
	public readonly kind = input.required<PerfKind>();
	public readonly index = input.required<number>();
	public readonly renders = input.required<number[]>();

	public rendered(): string {
		const renders = this.renders();
		renders[this.index()] = (renders[this.index()] ?? 0) + 1;
		return '';
	}
}

@Component({
	imports: [BrnMenuImports, PerfRow],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false" [open]="true">
			<button brnMenuTrigger>Open</button>
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuRadioGroup [defaultValue]="-1">
					@for (index of indexes; track index) {
						<brn-menu-perf-row [kind]="kind()" [index]="index" [renders]="renders" />
					}
				</div>
			</div>
		</div>
	`,
})
class PerfHost {
	public readonly kind = signal<PerfKind>('item');
	public readonly indexes = [0, 1, 2, 3];
	public readonly renders = [0, 0, 0, 0];
}

async function rendersWhenHighlightMoves(kind: PerfKind): Promise<number[]> {
	const fixture = TestBed.createComponent(PerfHost);
	const host = fixture.componentInstance;
	host.kind.set(kind);
	await settle(fixture);
	get('row-0').focus();
	await settle(fixture);
	host.renders.fill(0);
	await userEvent.keyboard('{ArrowDown}');
	await settle(fixture);
	expect(focused()).toBe('row-1');
	const renders = [...host.renders];
	fixture.destroy();
	return renders;
}

describe('BrnMenu item rendering', () => {
	it('perf: does not rerender menu items unnecessarily [menu-403]', async () => {
		const [first, second, third, fourth] = await rendersWhenHighlightMoves('item');
		expect(first).toBeGreaterThan(0);
		expect(second).toBeGreaterThan(0);
		expect([third, fourth]).toEqual([0, 0]);
	});

	it('perf: does not rerender menu items unnecessarily [menu-133]', async () => {
		const [first, second, third, fourth] = await rendersWhenHighlightMoves('checkbox');
		expect(first).toBeGreaterThan(0);
		expect(second).toBeGreaterThan(0);
		expect([third, fourth]).toEqual([0, 0]);
	});

	it('perf: does not rerender menu items unnecessarily [menu-492]', async () => {
		const [first, second, third, fourth] = await rendersWhenHighlightMoves('radio');
		expect(first).toBeGreaterThan(0);
		expect(second).toBeGreaterThan(0);
		expect([third, fourth]).toEqual([0, 0]);
	});
});
