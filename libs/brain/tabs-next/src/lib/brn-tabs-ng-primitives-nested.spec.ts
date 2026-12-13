import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BrnCompositeImports } from '@spartan-ng/brain/composite-next';
import { BrnToggle } from '@spartan-ng/brain/toggle-next';
import { BrnTabsImports } from '../index';
import { hostOf, radio, tab } from './brn-tabs-ng-primitives-testing.test';
import { click, focus, get, mount, press, settle } from './brn-tabs-testing.test';

@Component({
	selector: 'brn-test-tab-button',
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnTabsTrigger [value]="value()">{{ label() }}</button>
	`,
})
class TestTabButton {
	public readonly value = input.required<string>();
	public readonly label = input.required<string>();
}

function tabsWithPanelContent(content: string): string {
	return `<div brnTabs>
			<div brnTabsList>
				<button brnTabsTrigger value="overview">Overview</button>
				<button brnTabsTrigger value="features">Features</button>
			</div>
			<div brnTabsContent value="overview">${content}</div>
			<div brnTabsContent value="features">Features content</div>
		</div>`;
}

const toggleGroup = `<div brnCompositeRoot role="group" orientation="horizontal">
		<button brnToggle value="bold" data-testid="bold">Bold</button>
		<button brnToggle value="italic" data-testid="italic">Italic</button>
	</div>`;

const radioGroup = `<div brnCompositeRoot role="radiogroup" orientation="horizontal">
		<div brnCompositeItem role="radio" aria-checked="false">Small</div>
		<div brnCompositeItem role="radio" aria-checked="false">Large</div>
	</div>`;

const groups = [BrnCompositeImports, BrnToggle];

describe('tabs-next: ng-primitives tabs-primitive.test.ts, nesting', () => {
	describe('nested tabsets', () => {
		it('should keep outer and inner tabset state independent [ngtab-56]', async () => {
			const fixture = await mount(
				hostOf(`<div brnTabs>
					<div brnTabsList>
						<button brnTabsTrigger value="outer-1">Outer 1</button>
						<button brnTabsTrigger value="outer-2">Outer 2</button>
					</div>
					<div brnTabsContent value="outer-1">
						<div brnTabs>
							<div brnTabsList>
								<button brnTabsTrigger value="inner-1">Inner 1</button>
								<button brnTabsTrigger value="inner-2">Inner 2</button>
							</div>
							<div brnTabsContent value="inner-1">Inner 1 content</div>
							<div brnTabsContent value="inner-2">Inner 2 content</div>
						</div>
					</div>
					<div brnTabsContent value="outer-2">Outer 2 content</div>
				</div>`),
			);

			const outerFirst = tab('Outer 1');
			const outerSecond = tab('Outer 2');
			const innerFirst = tab('Inner 1');
			const innerSecond = tab('Inner 2');

			expect(outerFirst).toHaveAttribute('data-active');
			expect(innerFirst).toHaveAttribute('data-active');

			await click(fixture, innerSecond);

			expect(innerSecond).toHaveAttribute('data-active');
			expect(innerFirst).not.toHaveAttribute('data-active');
			expect(outerFirst).toHaveAttribute('data-active');
			expect(outerSecond).not.toHaveAttribute('data-active');

			await click(fixture, outerSecond);

			expect(outerSecond).toHaveAttribute('data-active');
			expect(outerFirst).not.toHaveAttribute('data-active');
			expect(innerSecond).toHaveAttribute('data-active');
			expect(innerFirst).not.toHaveAttribute('data-active');
		});
	});

	describe('roving focus groups inside a tab panel', () => {
		it('should keep arrow keys within a toggle group in the panel [ngtab-57]', async () => {
			const fixture = await mount(hostOf(tabsWithPanelContent(toggleGroup), groups));

			const bold = get('bold');
			const italic = get('italic');

			await focus(fixture, bold);
			await press(fixture, 'ArrowRight');
			expect(italic).toHaveFocus();

			await press(fixture, 'ArrowRight');
			expect(bold).toHaveFocus();
			expect(tab('Overview')).toHaveAttribute('data-active');
			expect(tab('Overview')).toHaveAttribute('tabindex', '0');
		});

		it('should give the tab list and a toggle group in the panel their own tab stops [ngtab-58]', async () => {
			await mount(hostOf(tabsWithPanelContent(toggleGroup), groups));

			expect(tab('Overview')).toHaveAttribute('tabindex', '0');
			expect(tab('Features')).toHaveAttribute('tabindex', '-1');
			expect(get('bold')).toHaveAttribute('tabindex', '0');
			expect(get('italic')).toHaveAttribute('tabindex', '-1');
		});

		it('should keep arrow keys within the tabs when a toggle group is in the panel [ngtab-59]', async () => {
			const fixture = await mount(hostOf(tabsWithPanelContent(toggleGroup), groups));

			const overview = tab('Overview');
			const features = tab('Features');

			await focus(fixture, overview);
			await press(fixture, 'ArrowRight');
			expect(features).toHaveFocus();

			await press(fixture, 'ArrowRight');
			expect(overview).toHaveFocus();

			await press(fixture, 'End');
			expect(features).toHaveFocus();
			expect(get('bold')).toHaveAttribute('tabindex', '0');
			expect(get('italic')).toHaveAttribute('tabindex', '-1');
		});

		it('should keep arrow keys within a radio group in the panel [ngtab-60]', async () => {
			const fixture = await mount(hostOf(tabsWithPanelContent(radioGroup), groups));

			const small = radio('Small');
			const large = radio('Large');

			await focus(fixture, small);
			await press(fixture, 'ArrowRight');
			expect(large).toHaveFocus();

			await press(fixture, 'ArrowRight');
			expect(small).toHaveFocus();
			expect(tab('Overview')).toHaveAttribute('data-active');
		});

		it('should give the tab list and a radio group in the panel their own tab stops [ngtab-61]', async () => {
			await mount(hostOf(tabsWithPanelContent(radioGroup), groups));

			expect(tab('Overview')).toHaveAttribute('tabindex', '0');
			expect(tab('Features')).toHaveAttribute('tabindex', '-1');
			expect(radio('Small')).toHaveAttribute('tabindex', '0');
			expect(radio('Large')).toHaveAttribute('tabindex', '-1');
		});

		it('should share one group between a toolbar in the panel and a toggle group inside it [ngtab-62]', async () => {
			const fixture = await mount(
				hostOf(
					tabsWithPanelContent(`<div brnCompositeRoot role="toolbar" orientation="horizontal" loopFocus="false" enableHomeAndEndKeys>
						<button brnCompositeItem type="button" data-testid="undo">Undo</button>
						<div role="group">
							<button brnToggle value="bold" data-testid="bold">Bold</button>
							<button brnToggle value="italic" data-testid="italic">Italic</button>
						</div>
					</div>`),
					groups,
				),
			);

			const undo = get('undo');
			const bold = get('bold');
			const italic = get('italic');

			expect(tab('Overview')).toHaveAttribute('tabindex', '0');
			expect(tab('Features')).toHaveAttribute('tabindex', '-1');
			expect(undo).toHaveAttribute('tabindex', '0');
			expect(bold).toHaveAttribute('tabindex', '-1');
			expect(italic).toHaveAttribute('tabindex', '-1');

			await focus(fixture, undo);
			await press(fixture, 'ArrowRight');
			expect(bold).toHaveFocus();

			await press(fixture, 'ArrowRight');
			expect(italic).toHaveFocus();

			await press(fixture, 'ArrowRight');
			expect(italic).toHaveFocus();

			await press(fixture, 'Home');
			expect(undo).toHaveFocus();
			expect(tab('Overview')).toHaveAttribute('data-active');
		});

		it('should keep arrow keys within a toggle group that appears in the panel later [ngtab-63]', async () => {
			const fixture = await mount(hostOf(tabsWithPanelContent(`@if (show()) {${toggleGroup}}`), groups));

			fixture.componentInstance.show.set(true);
			await settle(fixture);

			const bold = get('bold');
			const italic = get('italic');

			expect(tab('Overview')).toHaveAttribute('tabindex', '0');
			expect(bold).toHaveAttribute('tabindex', '0');
			expect(italic).toHaveAttribute('tabindex', '-1');

			await focus(fixture, bold);
			await press(fixture, 'ArrowRight');
			expect(italic).toHaveFocus();

			await press(fixture, 'ArrowRight');
			expect(bold).toHaveFocus();
		});

		it('should keep arrow keys within a tabset nested in the panel [ngtab-64]', async () => {
			const fixture = await mount(
				hostOf(
					tabsWithPanelContent(`<div brnTabs>
						<div brnTabsList>
							<button brnTabsTrigger value="daily">Daily</button>
							<button brnTabsTrigger value="weekly">Weekly</button>
						</div>
						<div brnTabsContent value="daily">Daily content</div>
						<div brnTabsContent value="weekly">Weekly content</div>
					</div>`),
				),
			);

			const overview = tab('Overview');
			const features = tab('Features');
			const daily = tab('Daily');
			const weekly = tab('Weekly');

			expect(overview).toHaveAttribute('tabindex', '0');
			expect(features).toHaveAttribute('tabindex', '-1');
			expect(daily).toHaveAttribute('tabindex', '0');
			expect(weekly).toHaveAttribute('tabindex', '-1');

			await focus(fixture, daily);
			await press(fixture, 'ArrowRight');
			expect(weekly).toHaveFocus();
			expect(overview).toHaveAttribute('data-active');

			await press(fixture, 'ArrowRight');
			expect(daily).toHaveFocus();

			await focus(fixture, overview);
			await press(fixture, 'ArrowRight');
			expect(features).toHaveFocus();

			await press(fixture, 'ArrowRight');
			expect(overview).toHaveFocus();
		});
	});

	describe('tab buttons declared in another component', () => {
		it('should move between a tab button from another template and a regular tab button [ngtab-65]', async () => {
			const fixture = await mount(
				hostOf(
					`<div brnTabs>
						<div brnTabsList>
							<brn-test-tab-button value="overview" label="Overview" />
							<button brnTabsTrigger value="features">Features</button>
						</div>
						<div brnTabsContent value="overview">Overview content</div>
						<div brnTabsContent value="features">Features content</div>
					</div>`,
					[TestTabButton],
				),
			);

			const overview = tab('Overview');
			const features = tab('Features');

			expect(overview).toHaveAttribute('tabindex', '0');
			expect(overview).toHaveAttribute('data-active');
			expect(features).toHaveAttribute('tabindex', '-1');

			await focus(fixture, overview);
			await press(fixture, 'ArrowRight');
			expect(features).toHaveFocus();

			await press(fixture, 'ArrowLeft');
			expect(overview).toHaveFocus();
		});
	});
});
