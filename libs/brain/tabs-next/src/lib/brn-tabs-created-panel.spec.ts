import {
	type AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	Directive,
	ElementRef,
	inject,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { BrnTabsImports } from '../index';
import { settle } from './brn-tabs-testing.test';

const STYLE = '.enters.enters { transition: opacity 50ms !important } .enters[data-starting-style] { opacity: 0 }';

function pressed(): void {
	document.querySelector<HTMLElement>('[data-press]')?.click();
}

function panel(): HTMLElement | null {
	return document.querySelector<HTMLElement>('.enters');
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a" (valueChange)="changes.push($event)">
			<div brnTabsList aria-label="Tabs">
				<button brnTabsTrigger value="a" data-away>A</button>
				<button brnTabsTrigger value="b" data-press>B</button>
			</div>
			<div *brnTabsPresence="'b'" brnTabsPanel class="enters">{{ text() }}</div>
		</div>
	`,
})
class Uncontrolled {
	public readonly fails = signal(false);
	public readonly changes: unknown[] = [];

	public text(): string {
		if (this.fails()) throw new Error('binding failed');
		return 'Panel';
	}
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="value()" (valueChange)="changed($event)">
			<div brnTabsList aria-label="Tabs">
				<button brnTabsTrigger value="a">A</button>
				<button brnTabsTrigger value="b" data-press>B</button>
			</div>
			<div *brnTabsPresence="'b'" brnTabsPanel class="enters">{{ text() }}</div>
		</div>
	`,
})
class Controlled {
	public readonly value = signal<unknown>('a');
	public readonly text = signal('before');
	public readonly present: boolean[] = [];

	public changed(value: unknown): void {
		this.present.push(panel() !== null);
		this.value.set(value);
		this.present.push(panel() !== null);
	}
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="b">
			<div brnTabsList aria-label="Tabs">
				<button brnTabsTrigger value="a">A</button>
				<button brnTabsTrigger value="b" data-press>B</button>
			</div>
			<div *brnTabsPresence="'b'" brnTabsPanel class="enters">Panel</div>
		</div>
	`,
})
class OpenFromTheStart {}

@Directive({ selector: 'input[brnTestFocus]' })
class FocusItself implements AfterViewInit {
	private readonly _element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

	ngAfterViewInit(): void {
		this._element.focus();
	}
}

@Component({
	imports: [BrnTabsImports, FocusItself],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="b">
			<div brnTabsList aria-label="Tabs">
				<button brnTabsTrigger value="a">A</button>
				<button brnTabsTrigger value="b" data-press>B</button>
			</div>
			<div *brnTabsPresence="'b'" brnTabsPanel class="enters">
				@if (true) {
					<input brnTestFocus />
				}
				{{ text() }}
			</div>
		</div>
	`,
})
class OpenWithFocus {
	public readonly fails = signal(false);

	public text(): string {
		if (this.fails()) throw new Error('binding failed');
		return 'Panel';
	}
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="b">
			<div brnTabsList aria-label="Tabs">
				<button brnTabsTrigger value="a">A</button>
				<button brnTabsTrigger value="b" data-press>B</button>
			</div>
			<div brnTabsPanel value="b" class="enters">Panel</div>
		</div>
	`,
})
class AlwaysThere {}

describe('a panel that is created', () => {
	const style = document.createElement('style');
	const errors: string[] = [];
	const runs: string[] = [];
	const ran = (event: TransitionEvent): void => {
		runs.push(event.propertyName);
	};
	const failed = (event: ErrorEvent): void => {
		event.preventDefault();
		event.stopImmediatePropagation();
		errors.push(event.message);
	};

	beforeEach(() => {
		style.textContent = STYLE;
		document.head.append(style);
		errors.length = 0;
		runs.length = 0;
		document.addEventListener('transitionrun', ran);
		window.addEventListener('error', failed, { capture: true });
	});

	afterEach(() => {
		style.remove();
		document.removeEventListener('transitionrun', ran);
		window.removeEventListener('error', failed, { capture: true });
		expect(errors).toEqual([]);
	});

	it.each([
		{ detection: 'zoneless', providers: [provideZonelessChangeDetection()] },
		{
			detection: 'zone.js',
			providers: [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }],
		},
	])('has its starting style in the task that creates it, with $detection change detection', async ({ providers }) => {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(Uncontrolled);
		await settle(fixture);
		pressed();
		const created = panel();
		expect(created).toHaveAttribute('data-starting-style');
		expect(created).not.toHaveAttribute('hidden');
		expect(created === null ? null : getComputedStyle(created).opacity).toBe('0');
	});

	it('does not enter when it is open from the start', async () => {
		const fixture = TestBed.createComponent(OpenFromTheStart);
		fixture.detectChanges();
		const created = panel();
		expect(created).not.toBeNull();
		expect(created).not.toHaveAttribute('data-starting-style');
		expect(created === null ? null : getComputedStyle(created).opacity).toBe('1');
		await settle(fixture);
		await settle(fixture);
		expect(runs).toEqual([]);
	});

	it('does not enter when it is open from the start and its content reads styles before its first check', async () => {
		const fixture = TestBed.createComponent(OpenWithFocus);
		await settle(fixture);
		await settle(fixture);
		expect(panel()?.contains(document.activeElement)).toBe(true);
		expect(runs).toEqual([]);
	});

	it('is not at its starting style when it is open from the start and a binding of its content fails', () => {
		const fixture = TestBed.createComponent(OpenWithFocus);
		fixture.componentInstance.fails.set(true);
		expect(() => {
			fixture.detectChanges();
		}).toThrow('binding failed');
		expect(panel()).not.toBeNull();
		expect(panel()).not.toHaveAttribute('data-starting-style');
	});

	it('has no starting style before its first check when it is always there', () => {
		TestBed.createComponent(AlwaysThere);
		expect(panel()).not.toBeNull();
		expect(panel()).not.toHaveAttribute('data-starting-style');
	});

	it('lets the error of its bindings out, and skips nothing else', async () => {
		const fixture = TestBed.createComponent(Uncontrolled);
		await settle(fixture);
		const host = fixture.componentInstance;
		host.fails.set(true);
		pressed();
		expect(() => {
			fixture.detectChanges();
		}).toThrow('binding failed');
		expect(host.changes).toEqual(['b']);

		host.fails.set(false);
		await settle(fixture);
		await settle(fixture);
		expect(panel()?.textContent).toBe('Panel');
		expect(panel()).not.toHaveAttribute('data-starting-style');
		expect(panel()).not.toHaveAttribute('hidden');
	});

	it('is at its starting style until a check gets through when a binding of its content fails', async () => {
		const fixture = TestBed.createComponent(Uncontrolled);
		await settle(fixture);
		fixture.componentInstance.fails.set(true);
		pressed();
		expect(() => {
			fixture.detectChanges();
		}).toThrow('binding failed');
		for (let frame = 0; frame < 4; frame++) await new Promise((resolve) => requestAnimationFrame(resolve));
		expect(panel()).toHaveAttribute('data-starting-style');
		fixture.componentInstance.fails.set(false);
		await settle(fixture);
		await settle(fixture);
		expect(panel()).not.toHaveAttribute('data-starting-style');
	});

	it('leaves again when its tab is left in the handler that selected it', async () => {
		const fixture = TestBed.createComponent(Uncontrolled);
		await settle(fixture);
		pressed();
		document.querySelector<HTMLElement>('[data-away]')?.click();
		expect(panel()).not.toBeNull();
		fixture.detectChanges();
		expect(panel()).not.toHaveAttribute('data-starting-style');
		for (let pass = 0; pass < 4; pass++) await settle(fixture);
		expect(panel()).toBeNull();
	});

	it('shows what its parent shows when it is created while the parent is checked', async () => {
		const fixture: ComponentFixture<Controlled> = TestBed.createComponent(Controlled);
		await settle(fixture);
		fixture.componentInstance.text.set('after');
		fixture.componentInstance.value.set('b');
		fixture.detectChanges();
		expect(panel()?.textContent).toBe('after');
		expect(panel()).toHaveAttribute('data-starting-style');
		await settle(fixture);
		await settle(fixture);
		expect(panel()).not.toHaveAttribute('data-starting-style');
	});

	it('comes after the change is emitted, once the controlled value is back', async () => {
		const fixture = TestBed.createComponent(Controlled);
		await settle(fixture);
		pressed();
		expect(fixture.componentInstance.present).toEqual([false, false]);
		await settle(fixture);
		expect(panel()).not.toBeNull();
	});
});
