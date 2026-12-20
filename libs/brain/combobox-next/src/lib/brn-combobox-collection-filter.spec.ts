import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports, brnComboboxItems } from '../index';
import { input, settle, until, visibleOptions } from './brn-combobox-testing.test';

interface Contact {
	readonly id: number;
	readonly name: string;
	readonly email: string;
}

const alice: Contact = { id: 1, name: 'Alice', email: 'alice@example.com' };
const bob: Contact = { id: 2, name: 'Bob', email: 'bob@other.com' };
const carol: Contact = { id: 3, name: 'Carol', email: 'carol@example.com' };
const contacts: readonly Contact[] = [alice, bob, carol];
const accessors = { getValue: (contact: Contact) => contact.id, getLabel: (contact: Contact) => contact.name };

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items" [filter]="filter" defaultOpen>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div *brnComboboxCollection="let contact of contacts" brnComboboxItem [value]="contact.id">
						{{ contact.name }}
					</div>
				</div>
			</div>
		</div>
	`,
})
class FlatHost {
	public readonly contacts = contacts;
	public readonly items = brnComboboxItems(contacts, accessors);
	public readonly seen: unknown[] = [];
	public filter: (item: unknown, query: string) => boolean = () => true;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [items]="items" [filter]="filter" defaultOpen>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div *brnComboboxCollection="let team of teams" brnComboboxGroup [items]="team.items">
						<div *brnComboboxCollection="let contact of team.items" brnComboboxItem [value]="contact.id">
							{{ contact.name }}
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class GroupedHost {
	public readonly teams = [
		{ value: 'Engineering', items: [alice, bob] },
		{ value: 'Design', items: [carol] },
	];
	public readonly items = brnComboboxItems<Contact, number>(this.teams, accessors);
	public readonly seen: unknown[] = [];
	public filter: (item: unknown, query: string) => boolean = () => true;
}

function names(): readonly string[] {
	return visibleOptions().map((option) => option.textContent?.trim() ?? '');
}

describe('BrnCombobox root filter with a collection, ported from createItems.test.tsx', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	it('passes source items to a custom root filter [cbx-189]', async () => {
		const created = TestBed.createComponent(FlatHost);
		fixture = created;
		const host = created.componentInstance;
		host.filter = (item) => {
			host.seen.push(item);
			return item === bob;
		};
		await settle(created);
		await userEvent.type(input(), 'x');
		await until(created, () => {
			expect(names()).toEqual(['Bob']);
		});
		expect(host.seen.every((item) => contacts.some((contact) => contact === item))).toBe(true);
		expect(new Set(host.seen)).toEqual(new Set(contacts));
	});

	it('lets a custom root filter match source fields that are neither the value nor the label [cbx-191]', async () => {
		const created = TestBed.createComponent(FlatHost);
		fixture = created;
		created.componentInstance.filter = (item, query) => contacts.some((c) => c === item && c.email.includes(query));
		await settle(created);
		await userEvent.type(input(), 'other.com');
		await until(created, () => {
			expect(names()).toEqual(['Bob']);
		});
	});

	it('passes leaf source items to a custom root filter [cbx-230]', async () => {
		const created = TestBed.createComponent(GroupedHost);
		fixture = created;
		const host = created.componentInstance;
		host.filter = (item) => {
			host.seen.push(item);
			return item === carol;
		};
		await settle(created);
		await userEvent.type(input(), 'x');
		await until(created, () => {
			expect(names()).toEqual(['Carol']);
		});
		expect(new Set(host.seen)).toEqual(new Set(contacts));
	});
});
