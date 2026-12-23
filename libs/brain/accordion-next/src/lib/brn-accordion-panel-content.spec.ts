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
import { BrnAccordion, BrnAccordionImports } from '../index';
import { settle } from './brn-accordion-testing.test';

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
	imports: [BrnAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion multiple>
			<div brnAccordionItem value="b">
				<h3 brnAccordionHeader><button brnAccordionTrigger data-away data-press>B</button></h3>
				<div *brnAccordionPresence brnAccordionPanel class="enters">Panel</div>
			</div>
		</div>
	`,
})
class FromEffect {
	public readonly root = viewChild.required(BrnAccordion);
	public readonly wanted = signal(false);
	public readonly runs: boolean[] = [];

	constructor() {
		// effect: the test is about an app that opens a panel in its own effect
		effect(() => {
			const wanted = this.wanted();
			this.runs.push(wanted);
			if (wanted) this.root().openAll();
		});
	}
}

@Component({
	imports: [BrnAccordionImports, FocusItself],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion multiple>
			<div brnAccordionItem value="b">
				<h3 brnAccordionHeader><button brnAccordionTrigger data-away data-press>B</button></h3>
				<div *brnAccordionPresence brnAccordionPanel class="enters"><input brnTestFocus /></div>
			</div>
		</div>
	`,
})
class Clicked {}

@Component({
	imports: [BrnAccordionImports, FocusItself],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion multiple [defaultValue]="['b']">
			<div brnAccordionItem value="b">
				<h3 brnAccordionHeader><button brnAccordionTrigger data-away data-press>B</button></h3>
				<div *brnAccordionPresence brnAccordionPanel class="enters"><input brnTestFocus /></div>
			</div>
		</div>
	`,
})
class Initial {}

@Component({
	imports: [BrnAccordionImports, Later],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion multiple [defaultValue]="['b']">
			<div brnAccordionItem value="b">
				<h3 brnAccordionHeader><button brnAccordionTrigger data-away data-press>B</button></h3>
				<div *brnAccordionPresence brnAccordionPanel class="enters">{{ later.value() }}</div>
			</div>
		</div>
		<brn-test-later #later [value]="text()" />
	`,
})
class ReadsLater {
	public readonly text = signal('from a later sibling');
}

@Component({
	imports: [BrnAccordionImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion multiple [value]="value()" [keepMounted]="keeps()">
			<div brnAccordionItem value="b">
				<div *brnAccordionPresence brnAccordionPanel class="enters">{{ text() }}</div>
			</div>
			<div brnAccordionItem value="c">
				<div *brnAccordionPresence brnAccordionPanel class="other">Other</div>
			</div>
		</div>
	`,
})
class BothInputs {
	public readonly value = signal<readonly string[]>([]);
	public readonly keeps = signal(false);
	public readonly fails = signal(false);

	public text(): string {
		if (this.fails()) throw new Error('binding failed');
		return 'Panel';
	}
}

describe('the content of a new panel', () => {
	it('does not tie the effect of an app that opens it to the state of the accordion', async () => {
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

	it('follows both inputs that change together when the panel they open fails', async () => {
		const fixture = TestBed.createComponent(BothInputs);
		await settle(fixture);
		const host = fixture.componentInstance;
		host.fails.set(true);
		host.value.set(['b']);
		host.keeps.set(true);
		expect(() => {
			fixture.detectChanges();
		}).toThrow('binding failed');
		host.fails.set(false);
		await settle(fixture);
		expect(document.querySelector('.other')).not.toBeNull();
	});
});
