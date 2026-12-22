import {
	ChangeDetectionStrategy,
	Component,
	DOCUMENT,
	type ElementRef,
	afterNextRender,
	inject,
	viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCompositeImports, brnScrollCompositeItemIntoView } from '../index';
import { focus, get, press, settle } from './brn-composite-testing.test';

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot>
			<button brnCompositeItem data-testid="1">1</button>
			<button brnCompositeItem data-testid="2">2</button>
			<input #portaled data-testid="portaled" value="ab" />
		</div>
	`,
})
class PortaledChildHost {
	private readonly _portaled = viewChild.required<ElementRef<HTMLInputElement>>('portaled');

	constructor() {
		const document = inject(DOCUMENT);
		afterNextRender(() => {
			document.body.appendChild(this._portaled().nativeElement);
		});
	}
}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCompositeRoot
			data-testid="root"
			orientation="horizontal"
			style="overflow-x: auto; width: 100px; margin-left: 400px; border: 4px solid"
		>
			<div style="display: flex; position: relative; border-left: 6px solid">
				@for (item of ['1', '2', '3', '4', '5', '6']; track item) {
					<div brnCompositeItem [active]="item === '3'" style="flex-shrink: 0; width: 80px">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class UnpositionedRootHost {}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot data-testid="root" orientation="horizontal" style="overflow-x: auto; width: 100px">
			<div data-testid="inner" style="overflow-x: auto; width: 300px">
				<div style="display: flex; width: 600px">
					@for (item of ['1', '2', '3', '4', '5', '6']; track item) {
						<div brnCompositeItem [attr.data-testid]="item" style="flex-shrink: 0; width: 80px">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class NestedScrollerHost {}

function field(testId: string): HTMLInputElement {
	const element = get(testId);
	if (!(element instanceof HTMLInputElement)) throw new Error(`${testId} is not an input`);
	return element;
}

describe('BrnCompositeRoot, from Base UI CompositeRoot.test.tsx', () => {
	it('ignores focus and arrow keys from children portaled outside the root [cmp-148]', async () => {
		const fixture = TestBed.createComponent(PortaledChildHost);
		await settle(fixture);
		const input = field('portaled');
		expect(input.parentElement).toBe(document.body);
		input.setSelectionRange(2, 2);
		focus(fixture, input);

		expect(input.selectionStart).toBe(2);

		press(fixture, input, 'ArrowRight');
		await settle(fixture);

		expect(input).toHaveFocus();
		expect(get('2')).toHaveAttribute('tabindex', '-1');
	});

	it('scrolls the active item into view on mount when the root is not positioned [cmp-149]', async () => {
		const fixture = TestBed.createComponent(UnpositionedRootHost);
		await settle(fixture);
		const contentEnd = 6 + 3 * 80;
		expect(get('root').scrollLeft).toBe(contentEnd - 100);
	});

	it('leaves out what a scroller between the root and the item has scrolled', async () => {
		const fixture = TestBed.createComponent(NestedScrollerHost);
		await settle(fixture);
		get('inner').scrollLeft = 100;

		brnScrollCompositeItemIntoView(get('root'), get('4'), 'ltr', 'horizontal');

		const itemEnd = 4 * 80 - 100;
		expect(get('root').scrollLeft).toBe(itemEnd - 100);
	});
});
