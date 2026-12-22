import { brnComposedContains } from './composed-contains';

interface Places {
	readonly outer: HTMLElement;
	readonly inner: HTMLElement;
}

const box = (document: Document, parent?: Node): HTMLElement => {
	const element = document.createElement('div');
	return parent === undefined ? element : parent.appendChild(element);
};
const shadowIn = (parent: Element, mode: ShadowRootMode): ShadowRoot =>
	box(parent.ownerDocument, parent).attachShadow({ mode });

const cases: readonly {
	readonly name: string;
	readonly inside: boolean;
	readonly build: (outer: HTMLElement, page: HTMLElement) => Places;
}[] = [
	{ name: 'the same element', inside: true, build: (outer) => ({ outer, inner: outer }) },
	{
		name: 'a child of a child',
		inside: true,
		build: (outer) => ({ outer, inner: box(document, box(document, outer)) }),
	},
	{ name: 'an element beside it', inside: false, build: (outer, page) => ({ outer, inner: box(document, page) }) },
	{ name: 'its own parent', inside: false, build: (outer, page) => ({ outer, inner: page }) },
	{
		name: 'an element in an open shadow root',
		inside: true,
		build: (outer) => ({ outer, inner: box(document, shadowIn(outer, 'open')) }),
	},
	{
		name: 'an element in a closed shadow root',
		inside: true,
		build: (outer) => ({ outer, inner: box(document, shadowIn(outer, 'closed')) }),
	},
	{
		name: 'an element in a closed shadow root in an open one',
		inside: true,
		build: (outer) => ({ outer, inner: box(document, shadowIn(box(document, shadowIn(outer, 'open')), 'closed')) }),
	},
	{
		name: 'an element in a shadow root beside it',
		inside: false,
		build: (outer, page) => ({ outer, inner: box(document, shadowIn(page, 'open')) }),
	},
	{
		name: 'its own shadow root',
		inside: true,
		build: (outer) => ({ outer, inner: box(document, outer.attachShadow({ mode: 'open' })) }),
	},
	{
		name: 'limit: an element slotted into it from outside its shadow root',
		inside: false,
		build: (_outer, page) => {
			const host = box(document, page);
			const outer = box(document, host.attachShadow({ mode: 'open' }));
			outer.appendChild(document.createElement('slot'));
			return { outer, inner: box(document, host) };
		},
	},
	{
		name: 'an element in a shadow root in a form whose control is named parentNode',
		inside: true,
		build: (outer) => {
			const form = outer.appendChild(document.createElement('form'));
			form.appendChild(document.createElement('input')).name = 'parentNode';
			return { outer, inner: box(document, shadowIn(form, 'open')) };
		},
	},
	{ name: 'a detached element', inside: false, build: (outer) => ({ outer, inner: box(document) }) },
	{
		name: 'an element in a shadow root when both are detached',
		inside: true,
		build: () => {
			const outer = box(document);
			return { outer, inner: box(document, shadowIn(outer, 'open')) };
		},
	},
];

describe('brnComposedContains', () => {
	const page = document.createElement('div');

	beforeEach(() => {
		document.body.append(page);
	});
	afterEach(() => {
		page.remove();
		page.replaceChildren();
	});

	it.each(cases)('$name: $inside', ({ inside, build }) => {
		const { outer, inner } = build(box(document, page), page);
		expect(brnComposedContains(outer, inner)).toBe(inside);
	});

	describe('in the document of a frame', () => {
		const framed = (): Document => {
			const frame = page.appendChild(document.createElement('iframe'));
			if (frame.contentDocument === null) throw new Error('the frame has no document');
			return frame.contentDocument;
		};

		it('finds a child, and nothing of the page around it', () => {
			const inFrame = framed();
			const outer = box(inFrame, inFrame.body);
			expect(brnComposedContains(outer, box(inFrame, outer))).toBe(true);
			expect(brnComposedContains(page, outer)).toBe(false);
		});

		it('looks through a shadow root that the page made and moved there', () => {
			const outer = box(document);
			const inner = box(document, shadowIn(outer, 'open'));
			framed().body.append(outer);
			expect(brnComposedContains(outer, inner)).toBe(true);
		});

		it('limit: does not look through a shadow root that the frame made', () => {
			const inFrame = framed();
			const outer = box(inFrame, inFrame.body);
			expect(brnComposedContains(outer, box(inFrame, shadowIn(outer, 'open')))).toBe(false);
		});
	});
});
