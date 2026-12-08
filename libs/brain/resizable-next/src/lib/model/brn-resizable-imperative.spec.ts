import { brnPx } from '@spartan-ng/brain/core';
import { describe, expect, test } from 'vitest';
import { brnCurrentLayout, brnPanelCollapsed, brnPanelSizeReport } from './brn-resizable-derived';
import { constraints, harness } from './brn-resizable-harness.test';

describe('imperative group methods', () => {
	test('getLayout returns the current group layout [rrp-299]', () => {
		const group = harness([{ defaultSize: 30 }, { defaultSize: 70 }]);
		expect(group.layout()).toEqual([30, 70]);
	});

	test('setLayout ignores a no-op layout update [rrp-301]', () => {
		const group = harness([{ defaultSize: 30 }, { defaultSize: 70 }]);
		group.send({ type: 'program-layout', layout: { 0: 30, 1: 70 } });
		expect(group.changes).toEqual([]);
	});

	test('setLayout ignores an invalid layout update [rrp-302]', () => {
		const group = harness([{ defaultSize: 30 }, { defaultSize: 70 }]);
		group.send({ type: 'program-layout', layout: { 0: 30, 1: 30, 2: 40 } });
		expect(group.changes).toEqual([]);
		expect(group.layout()).toEqual([30, 70]);
	});

	test('the layout waits for the group to be measured and ignores setLayout until then [rrp-55]', () => {
		const group = harness([{ defaultSize: 35, maxSize: 45 }, {}], { groupSize: 0 });
		expect(brnCurrentLayout(group.state())).toEqual({});
		group.send({ type: 'program-layout', layout: { 0: 45, 1: 55 } });
		expect(group.changes).toEqual([]);
		group.send({ type: 'measured', groupSize: brnPx(1000), metrics: [] });
		expect(group.layout()).toEqual([35, 65]);
	});

	test('setLayout validates and updates the group layout [rrp-303]', () => {
		const group = harness([{ defaultSize: 30, minSize: 20 }, { defaultSize: 70 }]);
		group.send({ type: 'program-layout', layout: { 0: 10, 1: 90 } });
		expect(group.changes).toEqual([[20, 80]]);
	});
});

describe('imperative panel methods', () => {
	describe('collapse', () => {
		test('does nothing if panel is not collapsible [rrp-305]', () => {
			const group = harness([{}, {}]);
			group.send({ type: 'program-collapse', panel: '0' });
			expect(group.changes).toEqual([]);
		});

		test('does nothing if panel is already collapsed [rrp-306]', () => {
			const group = harness([{ defaultSize: 0, collapsible: true }, {}]);
			group.send({ type: 'program-collapse', panel: '0' });
			expect(group.changes).toEqual([]);
		});

		test('resizes panel to collapsed size [rrp-307]', () => {
			const group = harness([{ defaultSize: 50, collapsible: true }, {}]);
			group.send({ type: 'program-collapse', panel: '0' });
			expect(group.changes).toEqual([[0, 100]]);
		});
	});

	describe('expand', () => {
		test('does nothing if panel is not collapsible [rrp-308]', () => {
			const group = harness([{ defaultSize: 0 }, {}]);
			group.send({ type: 'program-expand', panel: '0' });
			expect(group.changes).toEqual([]);
		});

		test('does nothing if panel is not collapsed [rrp-309]', () => {
			const group = harness([{ collapsible: true, defaultSize: 50 }, {}]);
			group.send({ type: 'program-expand', panel: '0' });
			expect(group.changes).toEqual([]);
		});

		test('expands the panel to the previous pre-collapse size [rrp-310]', () => {
			const group = harness([{ collapsible: true, defaultSize: 50, minSize: 25 }, {}]);
			group.send({ type: 'program-resize', panel: '0', size: '35' });
			group.send({ type: 'program-collapse', panel: '0' });
			group.send({ type: 'program-expand', panel: '0' });
			expect(group.changes).toEqual([
				[35, 65],
				[0, 100],
				[35, 65],
			]);
		});

		test('expands panel to the minimum size as a fallback [rrp-311]', () => {
			const group = harness([{ collapsible: true, defaultSize: 0, minSize: 25 }, {}]);
			group.send({ type: 'program-expand', panel: '0' });
			expect(group.changes).toEqual([[25, 75]]);
		});

		test('edge case: expands panel to a non-zero size if minSize is 0 [rrp-312]', () => {
			const group = harness([{ collapsible: true, defaultSize: 0, minSize: 0 }, {}]);
			group.send({ type: 'program-expand', panel: '0' });
			expect(group.changes).toEqual([[1, 99]]);
		});
	});

	test('getSize returns the current panel size [rrp-313]', () => {
		const group = harness([{ defaultSize: 25 }, { defaultSize: 75 }]);
		const [first = 0, second = 0] = group.layout();
		expect(brnPanelSizeReport(first, brnPx(1000))).toEqual({ asPercentage: 25, inPixels: 250 });
		expect(brnPanelSizeReport(second, brnPx(1000))).toEqual({ asPercentage: 75, inPixels: 750 });
	});

	describe('isCollapsed', () => {
		const [collapsible, other] = constraints([{ collapsible: true, collapsedSize: 10 }, {}]);

		test('returns true if collapsible and collapsed [rrp-314]', () => {
			expect(collapsible && brnPanelCollapsed(collapsible, 10)).toBe(true);
		});

		test('returns false if collapsible and expanded [rrp-315]', () => {
			expect(collapsible && brnPanelCollapsed(collapsible, 25)).toBe(false);
		});

		test('returns false if not collapsible [rrp-316]', () => {
			expect(other && brnPanelCollapsed(other, 0)).toBe(false);
		});
	});

	describe('resize', () => {
		test('ignores a no-op size update [rrp-317]', () => {
			const group = harness([{ defaultSize: 10 }, {}]);
			group.send({ type: 'program-resize', panel: '0', size: 100 });
			expect(group.changes).toEqual([]);
		});

		test('ignores an invalid size update [rrp-318]', () => {
			const group = harness([{ defaultSize: 10, minSize: 10 }, {}]);
			group.send({ type: 'program-resize', panel: '0', size: 0 });
			expect(group.changes).toEqual([]);
		});

		test('validates and updates the panel size [rrp-319]', () => {
			const group = harness([{ defaultSize: 25, minSize: 10 }, {}]);
			group.send({ type: 'program-resize', panel: '0', size: 0 });
			expect(group.changes).toEqual([[10, 90]]);
		});
	});
});
