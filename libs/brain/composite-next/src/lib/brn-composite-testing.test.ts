import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { BrnTextDirection } from '@spartan-ng/brain/core';
import { BrnCompositeImports } from '../index';
import { BrnCompositeRoot } from './brn-composite-root';
import type {
	BrnCompositeGridItemSize,
	BrnCompositeLoopTarget,
	BrnCompositeModifierKey,
	BrnCompositeOrientation,
} from './model/brn-composite-model';

export interface TestItem {
	readonly id: string;
	readonly tag?: 'div' | 'button' | 'input';
	readonly disabled?: boolean;
	readonly focusableWhenDisabled?: boolean;
	readonly active?: boolean;
	readonly index?: number;
	readonly nativeDisabled?: boolean;
	readonly hidden?: boolean;
	readonly display?: string;
	readonly value?: string;
	readonly label?: string | null;
	readonly metadata?: unknown;
}

export function list(...ids: string[]): TestItem[] {
	return ids.map((id) => ({ id }));
}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="before">Before</button>
		<div [attr.dir]="dir()" [attr.hidden]="ancestorHidden() ? '' : null">
			<div
				brnCompositeRoot
				data-testid="root"
				[orientation]="orientation()"
				[dir]="dir()"
				[loopFocus]="loopFocus()"
				[enableHomeAndEndKeys]="enableHomeAndEndKeys()"
				[stopEventPropagation]="stopEventPropagation()"
				[modifierKeys]="modifierKeys()"
				[highlightItemOnHover]="highlightItemOnHover()"
				[disabled]="disabled()"
				[disabledIndices]="disabledIndices()"
				[cols]="cols()"
				[dense]="dense()"
				[itemSizes]="itemSizes()"
				[loopTarget]="loopTarget()"
				[highlightedIndex]="highlightedIndex()"
				[style.display]="rootDisplay()"
				(highlightedIndexChange)="changes.push($event)"
				(keydown)="keydowns.push($event)"
			>
				@for (item of items(); track item.id) {
					@switch (item.tag ?? 'div') {
						@case ('button') {
							<button
								brnCompositeItem
								type="button"
								[attr.data-testid]="item.id"
								[attr.disabled]="item.nativeDisabled ? '' : null"
								[attr.hidden]="item.hidden ? '' : null"
								[disabled]="item.disabled ?? false"
								[focusableWhenDisabled]="item.focusableWhenDisabled ?? false"
								[active]="item.active ?? false"
								[index]="item.index ?? null"
								[label]="item.label"
								[metadata]="item.metadata ?? null"
							>
								{{ item.id }}
							</button>
						}
						@case ('input') {
							<input
								brnCompositeItem
								type="text"
								[attr.data-testid]="item.id"
								[attr.aria-disabled]="item.disabled ? 'true' : null"
								[value]="item.value ?? ''"
								[disabled]="item.disabled ?? false"
								[focusableWhenDisabled]="item.focusableWhenDisabled ?? false"
							/>
						}
						@default {
							<div
								brnCompositeItem
								[attr.data-testid]="item.id"
								[attr.hidden]="item.hidden ? '' : null"
								[style.display]="item.display ?? null"
								[disabled]="item.disabled ?? false"
								[focusableWhenDisabled]="item.focusableWhenDisabled ?? false"
								[active]="item.active ?? false"
								[index]="item.index ?? null"
								[label]="item.label"
								[metadata]="item.metadata ?? null"
							>
								{{ item.id }}
							</div>
						}
					}
				}
			</div>
		</div>
		<button type="button" data-testid="after">After</button>
	`,
})
export class CompositeHost {
	public readonly root = viewChild.required(BrnCompositeRoot);
	public readonly items = signal<readonly TestItem[]>(list('1', '2', '3'));
	public readonly orientation = signal<BrnCompositeOrientation>('both');
	public readonly dir = signal<BrnTextDirection | null>(null);
	public readonly loopFocus = signal(true);
	public readonly enableHomeAndEndKeys = signal(false);
	public readonly stopEventPropagation = signal(true);
	public readonly modifierKeys = signal<readonly BrnCompositeModifierKey[]>([]);
	public readonly highlightItemOnHover = signal(false);
	public readonly disabled = signal(false);
	public readonly disabledIndices = signal<readonly number[] | null>(null);
	public readonly cols = signal(1);
	public readonly dense = signal(false);
	public readonly itemSizes = signal<readonly BrnCompositeGridItemSize[] | null>(null);
	public readonly loopTarget = signal<BrnCompositeLoopTarget | null>(null);
	public readonly highlightedIndex = signal<number | null>(null);
	public readonly rootDisplay = signal<string | null>(null);
	public readonly ancestorHidden = signal(false);
	public readonly changes: number[] = [];
	public readonly keydowns: KeyboardEvent[] = [];
}

export async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 2; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
	fixture.detectChanges();
}

export async function mount(
	configure: (host: CompositeHost) => void = () => undefined,
): Promise<ComponentFixture<CompositeHost>> {
	const fixture = TestBed.createComponent(CompositeHost);
	configure(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

export function get(testId: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
	if (element === null) throw new Error(`no element with data-testid ${testId}`);
	return element;
}

export function tabIndexes(...testIds: string[]): (string | null)[] {
	return testIds.map((testId) => get(testId).getAttribute('tabindex'));
}

export function focus(fixture: ComponentFixture<unknown>, element: HTMLElement): void {
	element.focus();
	fixture.detectChanges();
}

export function press(
	fixture: ComponentFixture<unknown>,
	element: Element,
	key: string,
	init: KeyboardEventInit = {},
): boolean {
	const allowed = element.dispatchEvent(
		new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
	);
	fixture.detectChanges();
	return allowed;
}

export function focused(): string | null {
	return document.activeElement?.getAttribute('data-testid') ?? null;
}

export function walk(
	fixture: ComponentFixture<unknown>,
	keys: readonly string[],
	init: KeyboardEventInit = {},
): string[] {
	return keys.map((key) => {
		press(fixture, document.activeElement ?? document.body, key, init);
		return focused() ?? '';
	});
}
