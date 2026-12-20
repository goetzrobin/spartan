import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[multiple]="multiple()"
			[disabled]="disabled()"
			[open]="open()"
			[defaultOpen]="defaultOpen()"
			[isItemEqualToValue]="equal()"
			[(value)]="value"
			(valueChange)="changes.push($event)"
			(openChange)="opens.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger">
				<brn-select-value placeholder="Select an option" data-testid="value" />
			</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup" [id]="popupId()">
				@for (name of options(); track name) {
					<div
						brnSelectItem
						[value]="name"
						[disabled]="disabledOptions().includes(name)"
						[attr.data-testid]="'option-' + name"
						(click)="activated.push(name)"
					>
						{{ name }}
					</div>
				}
			</div>
		</div>
	`,
})
export class NgHost {
	public readonly multiple = signal(false);
	public readonly disabled = signal(false);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly defaultOpen = signal(false);
	public readonly popupId = signal<string | undefined>(undefined);
	public readonly equal = signal<((item: string, value: string) => boolean) | undefined>(undefined);
	public readonly value = signal<unknown>(null);
	public readonly options = signal<readonly string[]>(['Apple', 'Banana', 'Cherry']);
	public readonly disabledOptions = signal<readonly string[]>([]);
	public readonly changes: unknown[] = [];
	public readonly activated: string[] = [];
	public readonly opens: boolean[] = [];
}

export type NgFixture = ComponentFixture<NgHost>;

export function option(name: string): HTMLElement {
	return get(`option-${name}`);
}

export function lit(): string | null {
	return document.querySelector('[role="option"][data-highlighted]')?.textContent?.trim() ?? null;
}

export function expanded(): string | null {
	return get('trigger').getAttribute('aria-expanded');
}

export function selected(): string[] {
	return Array.from(document.querySelectorAll('[role="option"][aria-selected="true"]')).map((item) =>
		(item.textContent ?? '').trim(),
	);
}

export async function renderNg(setup: (host: NgHost) => void = () => undefined): Promise<NgFixture> {
	const fixture = TestBed.createComponent(NgHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

export async function opened(fixture: NgFixture): Promise<void> {
	await until(fixture, () => {
		expect(expanded()).toBe('true');
		expect(get('popup').checkVisibility()).toBe(true);
	});
	await settle(fixture);
}

export async function closed(fixture: NgFixture): Promise<void> {
	await until(fixture, () => {
		expect(expanded()).toBe('false');
		expect(find('popup')?.checkVisibility() ?? false).toBe(false);
	});
}

export async function openWithKey(fixture: NgFixture, key: string): Promise<void> {
	get('trigger').focus();
	await userEvent.keyboard(key);
	await opened(fixture);
}

export async function openWithClick(fixture: NgFixture): Promise<void> {
	await userEvent.click(get('trigger'));
	await opened(fixture);
}

export async function press(fixture: NgFixture, keys: string): Promise<void> {
	await userEvent.keyboard(keys);
	await settle(fixture);
}

export async function pick(fixture: NgFixture, name: string): Promise<void> {
	await userEvent.click(option(name));
	await settle(fixture);
}

export async function litIs(fixture: NgFixture, name: string | null): Promise<void> {
	await until(fixture, () => {
		expect(lit()).toBe(name);
	});
}

export async function pressOutside(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.click(document.body, { position: { x: 5, y: 500 }, force: true });
	await settle(fixture);
}

export async function leaveItems(fixture: ComponentFixture<unknown>): Promise<void> {
	await userEvent.hover(document.body, { position: { x: 5, y: 500 }, force: true });
	await settle(fixture);
}
