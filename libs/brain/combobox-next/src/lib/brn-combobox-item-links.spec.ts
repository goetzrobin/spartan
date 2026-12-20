import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div>
			<div brnCombobox defaultOpen>
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
					<div brnComboboxList (click)="$event.preventDefault()">
						<a brnComboboxItem value="page" href="/somewhere" data-testid="link-page">page</a>
						<a brnComboboxItem value="hash" href="#section" data-testid="link-hash">hash</a>
						<a brnComboboxItem value="plain" data-testid="anchor-plain">plain</a>
						<div brnComboboxItem value="two">two</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class LinkItemsHost {}

describe('BrnComboboxItem links', () => {
	let fixture: ComponentFixture<LinkItemsHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(): Promise<void> {
		fixture = TestBed.createComponent(LinkItemsHost);
		await settle(fixture);
	}

	it('clicking a link inside an item does not select or close (anchor with href) [cbx-155]', async () => {
		await mount();
		await userEvent.click(get('link-page'));
		await settle(fixture);
		expect(input().value).toBe('');
		expect(find('popup')).not.toBeNull();
	});

	it('clicking a hash link inside an item does not select and closes popup (anchor with #hash) [cbx-156]', async () => {
		await mount();
		await userEvent.click(get('link-hash'));
		await until(fixture, () => {
			expect(document.querySelector('[role="listbox"]')).toBeNull();
		});
		expect(input().value).toBe('');
	});

	it('clicking an anchor without href behaves like normal item (selects and closes) [cbx-157]', async () => {
		await mount();
		await userEvent.click(get('anchor-plain'));
		await until(fixture, () => {
			expect(input().value).toBe('plain');
		});
		await until(fixture, () => {
			expect(document.querySelector('[role="listbox"]')).toBeNull();
		});
	});
});
