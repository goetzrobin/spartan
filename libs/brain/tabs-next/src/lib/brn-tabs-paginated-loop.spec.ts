import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnTabsImports } from '../index';
import { BrnTabsList } from './brn-tabs-list';

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a">
			<div brnTabsPaginatedList #list [loopFocus]="loop">
				<button brnTabsPaginator="before">Previous</button>
				<div brnTabsPaginatedViewport>
					<div brnTabsPaginatedTrack>
						<div brnTabsPaginatedContent>
							<button brnTabsTrigger value="a">A</button>
							<button brnTabsTrigger value="b">B</button>
						</div>
					</div>
				</div>
				<button brnTabsPaginator="after">Next</button>
			</div>
		</div>
	`,
})
class LoopHost {
	public readonly loop = false;
	public readonly list = viewChild.required('list', { read: BrnTabsList });
}

describe('BrnTabsPaginatedList loopFocus', () => {
	it('forwards loopFocus to its tab list', async () => {
		const fixture = TestBed.createComponent(LoopHost);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(fixture.componentInstance.list().loopFocus()).toBe(false);
		fixture.destroy();
	});
});
