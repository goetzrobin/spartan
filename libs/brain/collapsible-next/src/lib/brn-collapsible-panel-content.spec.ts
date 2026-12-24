import {
	type AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	Directive,
	effect,
	ElementRef,
	inject,
	input,
	signal,
	viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCollapsible, BrnCollapsibleImports } from '../index';
import { settle } from './brn-collapsible-testing.test';

function clicked(mark: 'data-press' | 'data-away'): void {
	document.querySelector<HTMLElement>(`[${mark}]`)?.click();
}

function panel(): HTMLElement | null {
	return document.querySelector<HTMLElement>('.enters');
}

@Directive({ selector: 'input[brnTestFocus]' })
class FocusItself implements AfterViewInit {
	private readonly _element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

	ngAfterViewInit(): void {
		this._element.focus();
	}
}

@Component({ selector: 'brn-test-later', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class Later {
	public readonly value = input.required<string>();
}

@Component({
	imports: [BrnCollapsibleImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible>
			<button brnCollapsibleTrigger data-away data-press>B</button>
			<div *brnCollapsiblePresence brnCollapsiblePanel class="enters">Panel</div>
		</div>
	`,
})
class FromEffect {
	public readonly root = viewChild.required(BrnCollapsible);
	public readonly wanted = signal(false);
	public readonly runs: boolean[] = [];

	constructor() {
		// effect: the test is about an app that opens a panel in its own effect
		effect(() => {
			const wanted = this.wanted();
			this.runs.push(wanted);
			if (wanted) this.root().toggle();
		});
	}
}

@Component({
	imports: [BrnCollapsibleImports, FocusItself],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible>
			<button brnCollapsibleTrigger data-away data-press>B</button>
			<div *brnCollapsiblePresence brnCollapsiblePanel class="enters"><input brnTestFocus /></div>
		</div>
	`,
})
class Clicked {}

@Component({
	imports: [BrnCollapsibleImports, FocusItself],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible defaultOpen>
			<button brnCollapsibleTrigger data-away data-press>B</button>
			<div *brnCollapsiblePresence brnCollapsiblePanel class="enters"><input brnTestFocus /></div>
		</div>
	`,
})
class Initial {}

@Component({
	imports: [BrnCollapsibleImports, Later],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible defaultOpen>
			<button brnCollapsibleTrigger data-away data-press>B</button>
			<div *brnCollapsiblePresence brnCollapsiblePanel class="enters">{{ later.value() }}</div>
		</div>
		<brn-test-later #later [value]="text()" />
	`,
})
class ReadsLater {
	public readonly text = signal('from a later sibling');
}

describe('the content of a new panel', () => {
	it('does not tie the effect of an app that opens it to the state of the collapsible', async () => {
		const fixture = TestBed.createComponent(FromEffect);
		await settle(fixture);
		fixture.componentInstance.wanted.set(true);
		await settle(fixture);
		expect(panel()).not.toBeNull();
		clicked('data-away');
		await settle(fixture);
		await settle(fixture);
		expect(fixture.componentInstance.runs).toEqual([false, true]);
		expect(panel()).toBeNull();
	});

	it('lets content that focuses itself take the focus when a click opens it', async () => {
		const fixture = TestBed.createComponent(Clicked);
		await settle(fixture);
		clicked('data-press');
		await settle(fixture);
		expect(panel()?.contains(document.activeElement)).toBe(true);
	});

	it('lets content that focuses itself take the focus when it is open from the start', async () => {
		await settle(TestBed.createComponent(Initial));
		expect(panel()?.contains(document.activeElement)).toBe(true);
	});

	it('can read a sibling that comes later when it is open from the start', async () => {
		await settle(TestBed.createComponent(ReadsLater));
		expect(panel()?.textContent).toBe('from a later sibling');
	});
});
