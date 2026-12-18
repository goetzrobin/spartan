import {
	ChangeDetectionStrategy,
	Component,
	type ElementRef,
	Injector,
	afterNextRender,
	inject,
	signal,
	viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="open()" (openChange)="changed($event)" (openChangeComplete)="completed.push($event)">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem>Apple</div>
			</div>
		</div>
	`,
})
class ClosingHost {
	private readonly _injector = inject(Injector);
	public readonly open = signal(false);
	public readonly closeAfterOpen = signal(false);
	public readonly completed: boolean[] = [];

	public changed(open: boolean): void {
		this.open.set(open);
		if (open && this.closeAfterOpen()) {
			afterNextRender(() => this.open.set(false), { injector: this._injector });
		}
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [defaultOpen]="true" (openChangeComplete)="completed.push($event)">
			<button brnMenuTrigger>Toggle</button>
			<div brnMenuPopup *brnMenuPortal="let ctx; container: box()?.nativeElement ?? null" data-testid="menu">
				<div brnMenuItem>Item</div>
			</div>
		</div>
		@if (step() < 2) {
			<div #box data-testid="first"></div>
		} @else {
			<div #box data-testid="second"></div>
		}
	`,
})
class ContainerSwapHost {
	public readonly box = viewChild<ElementRef<HTMLElement>>('box');
	public readonly step = signal(0);
	public readonly completed: boolean[] = [];

	constructor() {
		afterNextRender(() => this.step.set(1));
		afterNextRender(() => this.step.set(2));
	}
}

describe('BrnMenu root (closing right after opening)', () => {
	it('unmounts the menu when its owner closes it right after a press opened it [menu-700]', async () => {
		const fixture = TestBed.createComponent(ClosingHost);
		const host = fixture.componentInstance;
		host.closeAfterOpen.set(true);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(host.completed.at(-1)).toBe(false);
		});
		expect(host.open()).toBe(false);
		expect(document.querySelector('[role="menu"]')).toBeNull();
		fixture.destroy();
	});
});

describe('BrnMenu root (openChangeComplete)', () => {
	it('reports the first opening once when the portal container is replaced while it opens [menu-702]', async () => {
		const fixture = TestBed.createComponent(ContainerSwapHost);
		const host = fixture.componentInstance;
		await until(fixture, () => {
			expect(host.step()).toBe(2);
			expect(get('second').contains(get('menu'))).toBe(true);
		});
		await settle(fixture, 50);
		expect(get('second').contains(document.querySelector('[role="menu"]'))).toBe(true);
		expect(host.completed).toEqual([true]);
		fixture.destroy();
	});
});
