import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" [open]="true">
			<button brnPopoverTrigger>Trigger</button>
			<div brnPopoverPopup *brnPopoverPortal [id]="popupId()" data-testid="popup">
				<h2 brnPopoverTitle [id]="titleId()" data-testid="title">Title</h2>
				<p brnPopoverDescription [id]="descriptionId()" data-testid="description">Description</p>
			</div>
		</div>
	`,
})
class PartIdsHost {
	public readonly popupId = signal<string | undefined>(undefined);
	public readonly titleId = signal<string | undefined>(undefined);
	public readonly descriptionId = signal<string | undefined>(undefined);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" [open]="true">
			<button brnPopoverTrigger>Trigger</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">
				@if (withOld()) {
					<h2 brnPopoverTitle [id]="oldId()('title')">Old</h2>
					<p brnPopoverDescription [id]="oldId()('description')">Old</p>
				}
				<h2 brnPopoverTitle id="new-title">New</h2>
				<p brnPopoverDescription id="new-description">New</p>
			</div>
		</div>
	`,
})
class TwoOfEachHost {
	public readonly withOld = signal(true);
	public readonly oldId = signal<(part: string) => string | undefined>((part) => `old-${part}`);
}

describe.each(brnChangeDetectionModes)('BrnPopover part ids (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	describe('prop: id', () => {
		let fixture: ComponentFixture<PartIdsHost>;
		let host: PartIdsHost;

		beforeEach(async () => {
			fixture = TestBed.createComponent(PartIdsHost);
			host = fixture.componentInstance;
			await until(fixture, () => find('popup') !== null);
		});

		afterEach(() => {
			fixture.destroy();
		});

		it('keeps the generated id of the popup when undefined [popup-10]', () => {
			const popup = get('popup');

			expect(popup.id).not.toBe('');
			expect(document.querySelector('[aria-haspopup="dialog"]')?.getAttribute('aria-controls')).toBe(popup.id);
		});

		it('labels the popup element with a custom id [title-5]', async () => {
			host.titleId.set('custom-title');
			await settle(fixture);

			expect(get('title').id).toBe('custom-title');
			expect(get('popup').getAttribute('aria-labelledby')).toBe('custom-title');
		});

		it('keeps the generated id of the title when undefined [title-4]', () => {
			expect(get('title').id).not.toBe('');
			expect(get('popup').getAttribute('aria-labelledby')).toBe(get('title').id);
		});

		it('describes the popup element with a custom id [description-1]', async () => {
			host.descriptionId.set('custom-description');
			await settle(fixture);

			expect(get('description').id).toBe('custom-description');
			expect(get('popup').getAttribute('aria-describedby')).toBe('custom-description');
		});

		it('keeps the generated id of the description when undefined [description-2]', () => {
			expect(get('description').id).not.toBe('');
			expect(get('popup').getAttribute('aria-describedby')).toBe(get('description').id);
		});
	});
	describe('with two titles and two descriptions', () => {
		let fixture: ComponentFixture<TwoOfEachHost>;

		beforeEach(async () => {
			fixture = TestBed.createComponent(TwoOfEachHost);
			await until(fixture, () => find('popup') !== null);
		});

		afterEach(() => {
			fixture.destroy();
		});

		async function keepsNewerWithoutId(attribute: string, newer: string): Promise<void> {
			expect(get('popup').getAttribute(attribute)).toBe(newer);

			fixture.componentInstance.oldId.set(() => undefined);
			await settle(fixture);

			expect(get('popup').getAttribute(attribute)).toBe(newer);
		}

		async function keepsNewerAfterUnmount(attribute: string, newer: string): Promise<void> {
			expect(get('popup').getAttribute(attribute)).toBe(newer);

			fixture.componentInstance.withOld.set(false);
			await settle(fixture);

			expect(get('popup').getAttribute(attribute)).toBe(newer);
		}

		it('does not let an older title that unmounts clear the newer title [title-8]', async () => {
			await keepsNewerAfterUnmount('aria-labelledby', 'new-title');
		});

		it('does not let an older title without an id clear the newer title [title-9]', async () => {
			await keepsNewerWithoutId('aria-labelledby', 'new-title');
		});

		it('does not let an older description that unmounts clear the newer description [description-5]', async () => {
			await keepsNewerAfterUnmount('aria-describedby', 'new-description');
		});

		it('does not let an older description without an id clear the newer description [description-6]', async () => {
			await keepsNewerWithoutId('aria-describedby', 'new-description');
		});
	});
});
