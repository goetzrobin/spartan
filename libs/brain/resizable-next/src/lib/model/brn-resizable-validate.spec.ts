import { describe, expect, test } from 'vitest';
import { type BrnLayout, type BrnPanelConstraints, brnValidateLayout } from './brn-resizable-layout';

function validatePanelGroupLayout(request: { layout: BrnLayout; panelConstraints: BrnPanelConstraints[] }): BrnLayout {
	const validation = brnValidateLayout(request.layout, request.panelConstraints);
	switch (validation.kind) {
		case 'valid': {
			return validation.layout;
		}
		case 'invalid': {
			throw new Error(validation.reason);
		}
	}
}

function c(partials: Partial<BrnPanelConstraints>[]): BrnPanelConstraints[] {
	return partials.map((current, index) => ({
		collapsedSize: 0,
		collapsible: false,
		defaultSize: null,
		maxSize: 100,
		minSize: 0,
		...current,
		panelId: `${index}`,
	}));
}

function l(numbers: number[]): BrnLayout {
	return Object.fromEntries(numbers.map((current, index) => [`${index}`, current]));
}

describe('validatePanelGroupLayout', () => {
	test('should accept requested layout if there are no constraints provided [rrp-323]', () => {
		expect(
			validatePanelGroupLayout({
				layout: l([10, 60, 30]),
				panelConstraints: c([{}, {}, {}]),
			}),
		).toEqual(l([10, 60, 30]));
	});

	test('should normalize layouts that do not total 100% [rrp-324]', () => {
		expect(
			validatePanelGroupLayout({
				layout: l([10, 20, 20]),
				panelConstraints: c([{}, {}, {}]),
			}),
		).toEqual(l([20, 40, 40]));

		expect(
			validatePanelGroupLayout({
				layout: l([50, 100, 50]),
				panelConstraints: c([{}, {}, {}]),
			}),
		).toEqual(l([25, 50, 25]));
	});

	test('should reject layouts that do not match the number of panels [rrp-325]', () => {
		expect(() =>
			validatePanelGroupLayout({
				layout: l([10, 20, 30]),
				panelConstraints: c([{}, {}]),
			}),
		).toThrow('Invalid 2 panel layout');

		expect(() =>
			validatePanelGroupLayout({
				layout: l([50, 50]),
				panelConstraints: c([{}, {}, {}]),
			}),
		).toThrow('Invalid 3 panel layout');
	});

	describe('minimum size constraints', () => {
		test('should adjust the layout to account for minimum percentage sizes [rrp-326]', () => {
			expect(
				validatePanelGroupLayout({
					layout: l([25, 75]),
					panelConstraints: c([
						{
							minSize: 35,
						},
						{},
					]),
				}),
			).toEqual(l([35, 65]));
		});

		test('should account for multiple panels with minimum size constraints [rrp-327]', () => {
			expect(
				validatePanelGroupLayout({
					layout: l([20, 60, 20]),
					panelConstraints: c([
						{
							minSize: 25,
						},
						{},
						{
							minSize: 25,
						},
					]),
				}),
			).toEqual(l([25, 50, 25]));
		});
	});

	describe('maximum size constraints', () => {
		test('should adjust the layout to account for maximum percentage sizes [rrp-328]', () => {
			expect(
				validatePanelGroupLayout({
					layout: l([25, 75]),
					panelConstraints: c([{}, { maxSize: 65 }]),
				}),
			).toEqual(l([35, 65]));
		});

		test('should account for multiple panels with maximum size constraints [rrp-329]', () => {
			expect(
				validatePanelGroupLayout({
					layout: l([20, 60, 20]),
					panelConstraints: c([
						{
							maxSize: 15,
						},
						{ maxSize: 50 },
						{},
					]),
				}),
			).toEqual(l([15, 50, 35]));
		});
	});

	describe('collapsible panels', () => {
		test("should not collapse a panel that's at or above the minimum size [rrp-330]", () => {
			expect(
				validatePanelGroupLayout({
					layout: l([25, 75]),
					panelConstraints: c([{ collapsible: true, minSize: 25 }, {}]),
				}),
			).toEqual(l([25, 75]));
		});

		test('should collapse a panel once it drops below the halfway point between collapsed and minimum percentage sizes [rrp-331]', () => {
			expect(
				validatePanelGroupLayout({
					layout: l([15, 85]),
					panelConstraints: c([
						{
							collapsible: true,
							collapsedSize: 10,
							minSize: 20,
						},
						{},
					]),
				}),
			).toEqual(l([20, 80]));

			expect(
				validatePanelGroupLayout({
					layout: l([14, 86]),
					panelConstraints: c([
						{
							collapsible: true,
							collapsedSize: 10,
							minSize: 20,
						},
						{},
					]),
				}),
			).toEqual(l([10, 90]));
		});
	});
});
