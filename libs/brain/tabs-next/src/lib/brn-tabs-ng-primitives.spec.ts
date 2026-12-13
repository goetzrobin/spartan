import { By } from '@angular/platform-browser';
import { BrnTabs } from '../index';
import { hostOf, list, panelOf, panelWith, tab, threeTabs } from './brn-tabs-ng-primitives-testing.test';
import { click, focus, get, mount, press, settle, tabs } from './brn-tabs-testing.test';

const TWO_TABS = `
	<div brnTabsList>
		<button brnTabsTrigger value="overview">Overview</button>
		<button brnTabsTrigger value="features">Features</button>
	</div>
	<div brnTabsContent value="overview">Overview content</div>
	<div brnTabsContent value="features">Features content</div>
`;

const CHANGES = '(valueChange)="changes.push($event)"';

describe('tabs-next: ng-primitives tabs-primitive.test.ts', () => {
	describe('roles & attributes', () => {
		it('should set role="tablist" on the tab list [ngtab-14]', async () => {
			await mount(hostOf(threeTabs()));
			expect(list()).toHaveAttribute('role', 'tablist');
			expect(list()).toHaveAttribute('brnTabsList');
		});

		it('should set role="tab" on each tab button [ngtab-15]', async () => {
			await mount(hostOf(threeTabs()));
			expect(tabs()).toHaveLength(3);
			expect(document.querySelectorAll('[brnTabsTrigger][role="tab"]')).toHaveLength(3);
		});

		it('should set role="tabpanel" on the active panel [ngtab-16]', async () => {
			await mount(hostOf(threeTabs()));
			expect(panelOf('Overview')).toHaveAttribute('role', 'tabpanel');
			expect(panelOf('Overview').textContent).toBe('Overview content');
		});

		it('should apply a generated id by default [ngtab-17]', async () => {
			await mount(hostOf(threeTabs()));
			const ids = [
				...tabs().map((element) => element.id),
				...['Overview', 'Features', 'Docs'].map((name) => panelOf(name).id),
			];
			for (const id of ids.slice(0, 3)) expect(id).toMatch(/^brn-tabs-trigger-/);
			for (const id of ids.slice(3)) expect(id).toMatch(/^brn-tabs-content-/);
			expect(new Set(ids).size).toBe(6);
			expect(get('root')).not.toHaveAttribute('id');
		});

		it('should reflect a custom id [ngtab-18]', async () => {
			await mount(
				hostOf(`<div brnTabs id="my-tabs" data-testid="root">
					<div brnTabsList>
						<button brnTabsTrigger value="overview" id="my-tab">Overview</button>
						<button brnTabsTrigger value="features">Features</button>
					</div>
					<div brnTabsContent value="overview" id="my-panel">Overview content</div>
					<div brnTabsContent value="features">Features content</div>
				</div>`),
			);
			expect(get('root')).toHaveAttribute('id', 'my-tabs');
			expect(tab('Overview')).toHaveAttribute('id', 'my-tab');
			expect(panelWith('Overview content')).toHaveAttribute('id', 'my-panel');
			expect(tab('Overview')).toHaveAttribute('aria-controls', 'my-panel');
			expect(panelWith('Overview content')).toHaveAttribute('aria-labelledby', 'my-tab');
		});

		it('should mirror the tabset orientation onto the tab list, aria-orientation only when vertical [ngtab-19]', async () => {
			const fixture = await mount(hostOf(threeTabs('[orientation]="orientation()"')));
			expect(list()).not.toHaveAttribute('aria-orientation');
			expect(list()).toHaveAttribute('data-orientation', 'horizontal');

			fixture.componentInstance.orientation.set('vertical');
			await settle(fixture);
			expect(list()).toHaveAttribute('aria-orientation', 'vertical');
		});
	});

	describe('selection', () => {
		it('should select the first tab by default [ngtab-20]', async () => {
			await mount(hostOf(threeTabs()));
			expect(tab('Overview')).toHaveAttribute('data-active');
			expect(tab('Features')).not.toHaveAttribute('data-active');
		});

		it('should select the tab named by the value input [ngtab-21]', async () => {
			await mount(hostOf(threeTabs('brnTabs value="features"')));
			expect(tab('Features')).toHaveAttribute('data-active');
			expect(tab('Overview')).not.toHaveAttribute('data-active');
		});

		it('should select a tab when clicked and emit valueChange [ngtab-22]', async () => {
			const fixture = await mount(hostOf(threeTabs(CHANGES)));
			expect(fixture.componentInstance.changes).toEqual(['overview']);

			const features = tab('Features');
			await click(fixture, features);

			expect(features).toHaveAttribute('data-active');
			expect(tab('Overview')).not.toHaveAttribute('data-active');
			expect(fixture.componentInstance.changes).toEqual(['overview', 'features']);
		});

		it('should not re-emit when the already-selected tab is clicked [ngtab-23]', async () => {
			const fixture = await mount(hostOf(threeTabs(`brnTabs value="overview" ${CHANGES}`)));

			await click(fixture, tab('Overview'));
			expect(fixture.componentInstance.changes).toEqual([]);
			expect(tab('Overview')).toHaveAttribute('data-active');
		});

		it('should reflect a bound value that changes from the host [ngtab-24]', async () => {
			const fixture = await mount(hostOf(`<div brnTabs [value]="value()">${TWO_TABS}</div>`));

			expect(tab('Overview')).toHaveAttribute('data-active');

			fixture.componentInstance.value.set('features');
			await settle(fixture);

			expect(tab('Features')).toHaveAttribute('data-active');
			expect(tab('Overview')).not.toHaveAttribute('data-active');
		});

		it('should select the tab button even when there are no tab panels [ngtab-25]', async () => {
			const fixture = await mount(
				hostOf(`<div brnTabs value="features">
					<div brnTabsList>
						<button brnTabsTrigger value="overview">Overview</button>
						<button brnTabsTrigger value="features">Features</button>
					</div>
				</div>`),
			);

			expect(tab('Features')).toHaveAttribute('data-active');
			expect(tab('Features')).not.toHaveAttribute('aria-controls');
			await settle(fixture);
			expect(tab('Overview')).not.toHaveAttribute('data-active');
		});
	});

	describe('aria-selected & panel wiring', () => {
		it('should expose aria-selected reflecting the active state [ngtab-26]', async () => {
			await mount(hostOf(threeTabs()));

			expect(tab('Overview')).toHaveAttribute('aria-selected', 'true');
			expect(tab('Features')).toHaveAttribute('aria-selected', 'false');
		});

		it('should update aria-selected & data-active when selection changes [ngtab-27]', async () => {
			const fixture = await mount(hostOf(threeTabs()));

			const overview = tab('Overview');
			const features = tab('Features');

			await click(fixture, features);

			expect(features).toHaveAttribute('aria-selected', 'true');
			expect(features).toHaveAttribute('data-active');
			expect(overview).toHaveAttribute('aria-selected', 'false');
			expect(overview).not.toHaveAttribute('data-active');
		});

		it('should point each tab aria-controls at its panel id [ngtab-28]', async () => {
			await mount(hostOf(threeTabs()));

			for (const [name, text] of [
				['Overview', 'Overview content'],
				['Features', 'Features content'],
				['Docs', 'Docs content'],
			] as const) {
				expect(panelWith(text).id).not.toBe('');
				expect(tab(name).getAttribute('aria-controls')).toBe(panelWith(text).id);
			}
		});

		it('should point each panel aria-labelledby at its tab id [ngtab-29]', async () => {
			await mount(hostOf(threeTabs()));

			for (const [name, text] of [
				['Overview', 'Overview content'],
				['Features', 'Features content'],
				['Docs', 'Docs content'],
			] as const) {
				expect(tab(name).id).not.toBe('');
				expect(panelWith(text).getAttribute('aria-labelledby')).toBe(tab(name).id);
			}
		});

		it('should only expose the active panel and hide the inactive ones [ngtab-30]', async () => {
			await mount(hostOf(threeTabs()));

			const activePanel = panelOf('Overview');
			const hiddenPanel = panelWith('Features content');

			expect(activePanel).toHaveAttribute('tabindex', '0');
			expect(activePanel).not.toHaveAttribute('hidden');
			expect(activePanel).not.toHaveAttribute('inert');
			expect(activePanel).toBeVisible();

			expect(hiddenPanel).toHaveAttribute('tabindex', '-1');
			expect(hiddenPanel).toHaveAttribute('hidden');
			expect(hiddenPanel).toHaveAttribute('inert');
			expect(hiddenPanel).not.toBeVisible();
		});

		it('should move tabindex/hidden between panels when switching tabs [ngtab-31]', async () => {
			const fixture = await mount(hostOf(threeTabs()));

			await click(fixture, tab('Features'));

			const overviewPanel = panelWith('Overview content');
			const featuresPanel = panelOf('Features');

			expect(featuresPanel).toHaveAttribute('tabindex', '0');
			expect(featuresPanel).not.toHaveAttribute('hidden');
			expect(featuresPanel).toBeVisible();
			expect(overviewPanel).toHaveAttribute('tabindex', '-1');
			expect(overviewPanel).toHaveAttribute('hidden');
			expect(overviewPanel).not.toBeVisible();
		});
	});

	describe('roving focus (tabindex)', () => {
		it('should place tabindex="0" on one tab and "-1" on the others [ngtab-32]', async () => {
			await mount(hostOf(threeTabs()));

			expect(tab('Overview')).toHaveAttribute('tabindex', '0');
			expect(tab('Features')).toHaveAttribute('tabindex', '-1');
			expect(tab('Docs')).toHaveAttribute('tabindex', '-1');
		});

		it('should move the tabbable tab as focus roves with the arrow keys [ngtab-33]', async () => {
			const fixture = await mount(hostOf(threeTabs()));

			const overview = tab('Overview');
			const features = tab('Features');

			await focus(fixture, overview);
			await press(fixture, 'ArrowRight');

			expect(features).toHaveAttribute('tabindex', '0');
			expect(overview).toHaveAttribute('tabindex', '-1');
		});

		it('should make the selected tab the tab stop (ARIA APG) [ngtab-34]', async () => {
			await mount(hostOf(threeTabs('brnTabs value="features"')));

			const overview = tab('Overview');
			const features = tab('Features');

			expect(features).toHaveAttribute('data-active');
			expect(features).toHaveAttribute('aria-selected', 'true');
			expect(features).toHaveAttribute('tabindex', '0');
			expect(overview).toHaveAttribute('tabindex', '-1');
		});

		it('should make the first tab the tab stop when none is selected [ngtab-35]', async () => {
			await mount(hostOf(threeTabs('brnTabs [value]="value()"')), (host) => {
				host.value.set(null);
			});
			expect(tabs().map((element) => element.getAttribute('aria-selected'))).toEqual(['false', 'false', 'false']);
			expect(tab('Overview')).toHaveAttribute('tabindex', '0');
			expect(tab('Features')).toHaveAttribute('tabindex', '-1');
			expect(tab('Docs')).toHaveAttribute('tabindex', '-1');
		});

		it('should move the tab stop when the selection changes programmatically (focus outside) [ngtab-36]', async () => {
			const fixture = await mount(hostOf(threeTabs('brnTabs [value]="value()"')));

			const overview = tab('Overview');
			const features = tab('Features');
			expect(overview).toHaveAttribute('tabindex', '0');

			fixture.componentInstance.value.set('features');
			await settle(fixture);

			expect(features).toHaveAttribute('tabindex', '0');
			expect(overview).toHaveAttribute('tabindex', '-1');
		});
	});

	describe('keyboard navigation', () => {
		it('should move focus & activate with ArrowRight/ArrowLeft (horizontal) [ngtab-37]', async () => {
			const fixture = await mount(hostOf(threeTabs('activationMode="automatic"')));

			const overview = tab('Overview');
			const features = tab('Features');
			const docs = tab('Docs');

			await focus(fixture, overview);

			await press(fixture, 'ArrowRight');
			expect(features).toHaveFocus();
			expect(features).toHaveAttribute('data-active');

			await press(fixture, 'ArrowRight');
			expect(docs).toHaveFocus();
			expect(docs).toHaveAttribute('data-active');

			await press(fixture, 'ArrowLeft');
			expect(features).toHaveFocus();
			expect(features).toHaveAttribute('data-active');
		});

		it('should move focus & activate with ArrowDown/ArrowUp (vertical) [ngtab-38]', async () => {
			const fixture = await mount(hostOf(threeTabs('orientation="vertical" activationMode="automatic"')));

			const overview = tab('Overview');
			const features = tab('Features');
			const docs = tab('Docs');

			await focus(fixture, overview);

			await press(fixture, 'ArrowDown');
			expect(features).toHaveFocus();
			expect(features).toHaveAttribute('data-active');

			await press(fixture, 'ArrowDown');
			expect(docs).toHaveFocus();
			expect(docs).toHaveAttribute('data-active');

			await press(fixture, 'ArrowUp');
			expect(features).toHaveFocus();
			expect(features).toHaveAttribute('data-active');
		});

		it('should jump to the first and last tabs with Home and End [ngtab-39]', async () => {
			const fixture = await mount(hostOf(threeTabs('defaultValue="features" activationMode="automatic"')));

			const overview = tab('Overview');
			const features = tab('Features');
			const docs = tab('Docs');
			expect(features).toHaveAttribute('data-active');

			await focus(fixture, features);

			await press(fixture, 'Home');
			expect(overview).toHaveFocus();
			expect(overview).toHaveAttribute('data-active');

			await press(fixture, 'End');
			expect(docs).toHaveFocus();
			expect(docs).toHaveAttribute('data-active');
		});

		it('should ignore vertical keys in horizontal orientation [ngtab-40]', async () => {
			const fixture = await mount(hostOf(threeTabs()));

			const overview = tab('Overview');
			await focus(fixture, overview);

			await press(fixture, 'ArrowDown');
			await press(fixture, 'ArrowUp');

			expect(overview).toHaveFocus();
			expect(overview).toHaveAttribute('data-active');
		});

		it('should ignore horizontal keys in vertical orientation [ngtab-41]', async () => {
			const fixture = await mount(hostOf(threeTabs('orientation="vertical"')));

			const overview = tab('Overview');
			await focus(fixture, overview);

			await press(fixture, 'ArrowLeft');
			await press(fixture, 'ArrowRight');

			expect(overview).toHaveFocus();
			expect(overview).toHaveAttribute('data-active');
		});

		it('should wrap arrow navigation around the tab list (loopFocus defaults to true) [ngtab-42]', async () => {
			const fixture = await mount(hostOf(threeTabs()));

			const overview = tab('Overview');
			const docs = tab('Docs');

			await focus(fixture, overview);
			await press(fixture, 'ArrowRight');
			await press(fixture, 'ArrowRight');
			expect(docs).toHaveFocus();

			await press(fixture, 'ArrowRight');
			expect(overview).toHaveFocus();

			await press(fixture, 'ArrowLeft');
			expect(docs).toHaveFocus();
		});

		it('should not wrap when loopFocus is false [ngtab-43]', async () => {
			const fixture = await mount(hostOf(threeTabs('activationMode="automatic"', 'loopFocus="false"')));

			const overview = tab('Overview');
			const docs = tab('Docs');

			await focus(fixture, overview);
			await press(fixture, 'ArrowLeft');
			expect(overview).toHaveFocus();

			await press(fixture, 'ArrowRight');
			await press(fixture, 'ArrowRight');
			expect(docs).toHaveFocus();

			await press(fixture, 'ArrowRight');
			expect(docs).toHaveFocus();
			expect(docs).toHaveAttribute('data-active');
		});
	});

	describe('orientation', () => {
		it('should default to horizontal [ngtab-44]', async () => {
			await mount(hostOf(threeTabs()));
			expect(list()).toHaveAttribute('data-orientation', 'horizontal');
		});

		it('should honour the vertical orientation input [ngtab-45]', async () => {
			await mount(hostOf(threeTabs('orientation="vertical"')));
			expect(list()).toHaveAttribute('data-orientation', 'vertical');
		});

		it('should update orientation dynamically [ngtab-46]', async () => {
			const fixture = await mount(hostOf(`<div brnTabs [orientation]="orientation()">${TWO_TABS}</div>`));

			const tablist = list();
			expect(tablist).toHaveAttribute('data-orientation', 'horizontal');

			fixture.componentInstance.orientation.set('vertical');
			await settle(fixture);

			expect(tablist).toHaveAttribute('data-orientation', 'vertical');
			expect(tablist).toHaveAttribute('aria-orientation', 'vertical');
		});
	});

	describe('activation mode', () => {
		it('should not activate on focus by default, and activate on focus when automatic [ngtab-47]', async () => {
			const fixture = await mount(
				hostOf(`@if (show()) { ${threeTabs('activationMode="automatic"')} } @else { ${threeTabs()} }`),
			);

			await focus(fixture, tab('Features'));
			expect(tab('Overview')).toHaveAttribute('data-active');
			expect(tab('Features')).not.toHaveAttribute('data-active');

			fixture.componentInstance.show.set(true);
			await settle(fixture);
			const overview = tab('Overview');
			const features = tab('Features');
			expect(overview).toHaveAttribute('data-active');

			await focus(fixture, features);

			expect(features).toHaveAttribute('data-active');
			expect(overview).not.toHaveAttribute('data-active');
		});

		it('should not activate on focus in manual mode; click activates [ngtab-48]', async () => {
			const fixture = await mount(hostOf(threeTabs('', '[activateOnFocus]="false"')));

			const overview = tab('Overview');
			const features = tab('Features');

			await focus(fixture, features);
			expect(overview).toHaveAttribute('data-active');
			expect(features).not.toHaveAttribute('data-active');

			await click(fixture, features);
			expect(features).toHaveAttribute('data-active');
			expect(overview).not.toHaveAttribute('data-active');
		});

		it('should rove focus without activating in manual mode [ngtab-49]', async () => {
			const fixture = await mount(hostOf(threeTabs('activationMode="manual"')));

			const overview = tab('Overview');
			const features = tab('Features');

			await focus(fixture, overview);
			await press(fixture, 'ArrowRight');

			expect(features).toHaveFocus();
			expect(overview).toHaveAttribute('data-active');
			expect(features).not.toHaveAttribute('data-active');
		});
	});

	describe('disabled tabs', () => {
		it('should expose aria-disabled/data-disabled and block click selection [ngtab-50]', async () => {
			const fixture = await mount(
				hostOf(`<div brnTabs ${CHANGES}>
					<div brnTabsList>
						<button brnTabsTrigger value="overview">Overview</button>
						<button brnTabsTrigger value="features" disabled>Features</button>
					</div>
					<div brnTabsContent value="overview">Overview content</div>
					<div brnTabsContent value="features">Features content</div>
				</div>`),
			);

			const features = tab('Features');
			expect(features).toHaveAttribute('aria-disabled', 'true');
			expect(features).not.toHaveAttribute('disabled');
			expect(features).toHaveAttribute('data-disabled');

			await click(fixture, features);
			expect(features).not.toHaveAttribute('data-active');
			expect(tab('Overview')).toHaveAttribute('data-active');
			expect(fixture.componentInstance.changes).toEqual(['overview']);
		});

		it('should land on disabled tabs during keyboard navigation without selecting them [ngtab-51]', async () => {
			const fixture = await mount(
				hostOf(`<div brnTabs activationMode="automatic">
					<div brnTabsList>
						<button brnTabsTrigger value="overview">Overview</button>
						<button brnTabsTrigger value="features" disabled>Features</button>
						<button brnTabsTrigger value="docs">Docs</button>
					</div>
					<div brnTabsContent value="overview">Overview content</div>
					<div brnTabsContent value="features">Features content</div>
					<div brnTabsContent value="docs">Docs content</div>
				</div>`),
			);

			const overview = tab('Overview');
			const features = tab('Features');
			const docs = tab('Docs');

			await focus(fixture, overview);
			await press(fixture, 'ArrowRight');

			expect(features).toHaveFocus();
			expect(features).not.toHaveAttribute('data-active');
			expect(overview).toHaveAttribute('data-active');

			await press(fixture, 'ArrowRight');

			expect(docs).toHaveFocus();
			expect(docs).toHaveAttribute('data-active');
		});

		it('should default selection to the first non-disabled tab [ngtab-52]', async () => {
			await mount(
				hostOf(`<div brnTabs>
					<div brnTabsList>
						<button brnTabsTrigger value="overview" disabled>Overview</button>
						<button brnTabsTrigger value="features">Features</button>
					</div>
					<div brnTabsContent value="overview">Overview content</div>
					<div brnTabsContent value="features">Features content</div>
				</div>`),
			);

			expect(tab('Overview')).not.toHaveAttribute('data-active');
			expect(tab('Features')).toHaveAttribute('data-active');
		});
	});

	describe('direction (RTL)', () => {
		it('should move to the NEXT tab on ArrowLeft in horizontal RTL [ngtab-53]', async () => {
			const fixture = await mount(hostOf(`<div dir="rtl">${threeTabs()}</div>`));

			const overview = tab('Overview');
			const features = tab('Features');

			await focus(fixture, overview);
			await press(fixture, 'ArrowLeft');

			expect(features).toHaveFocus();
		});

		it('should move to the PREVIOUS tab on ArrowRight in horizontal RTL [ngtab-54]', async () => {
			const fixture = await mount(hostOf(`<div dir="rtl">${threeTabs()}</div>`));

			const overview = tab('Overview');
			const features = tab('Features');

			await focus(fixture, overview);
			await press(fixture, 'ArrowLeft');
			expect(features).toHaveFocus();

			await press(fixture, 'ArrowRight');
			expect(overview).toHaveFocus();
		});

		it('should keep Home=first / End=last (not flipped) in RTL [ngtab-55]', async () => {
			const fixture = await mount(hostOf(`<div dir="rtl">${threeTabs()}</div>`));

			const overview = tab('Overview');
			const docs = tab('Docs');

			await focus(fixture, overview);
			await press(fixture, 'End');
			expect(docs).toHaveFocus();

			await press(fixture, 'Home');
			expect(overview).toHaveFocus();
		});
	});

	describe('edge cases', () => {
		it('should render an empty tab list gracefully [ngtab-66]', async () => {
			await mount(hostOf(`<div brnTabs data-testid="root"><div brnTabsList></div></div>`));
			expect(list()).toBeInTheDocument();
			expect(tabs()).toHaveLength(0);
		});

		it('should fall back to the first tab for an unknown initial value [ngtab-67]', async () => {
			const fixture = await mount(hostOf(threeTabs(`defaultValue="nonexistent" ${CHANGES}`)));
			expect(tab('Overview')).toHaveAttribute('data-active');
			expect(tab('Overview')).toHaveAttribute('tabindex', '0');
			expect(panelOf('Overview')).not.toHaveAttribute('hidden');
			expect(fixture.componentInstance.changes).toEqual(['overview']);
		});
	});

	describe('directive API', () => {
		it('should select a tab via the select() method [ngtab-68]', async () => {
			const fixture = await mount(hostOf(threeTabs(CHANGES)));

			const tabset = fixture.debugElement.query(By.directive(BrnTabs)).injector.get(BrnTabs);

			tabset.select('docs');
			await settle(fixture);

			expect(tab('Docs')).toHaveAttribute('data-active');
			expect(panelOf('Docs')).not.toHaveAttribute('hidden');
			expect(fixture.componentInstance.changes).toEqual(['overview', 'docs']);
		});

		it('should update orientation via the orientation input [ngtab-69]', async () => {
			const fixture = await mount(hostOf(threeTabs('[orientation]="orientation()"')));

			const tabset = fixture.debugElement.query(By.directive(BrnTabs)).injector.get(BrnTabs);
			expect(tabset.currentOrientation()).toBe('horizontal');

			fixture.componentInstance.orientation.set('vertical');
			await settle(fixture);

			expect(tabset.currentOrientation()).toBe('vertical');
			expect(list()).toHaveAttribute('data-orientation', 'vertical');
			expect(get('root')).toHaveAttribute('data-orientation', 'vertical');
		});
	});
});
