import { brnTabbableBeside } from './brn-popover-tabbables';

describe('the tabbable element beside an anchor', () => {
	let host: HTMLElement;

	function get(id: string, root: ParentNode = host): HTMLElement {
		const element = root.querySelector<HTMLElement>(`#${id}`);
		if (element === null) throw new Error(`no element with the id "${id}"`);
		return element;
	}

	function shadowRoot(html: string): ShadowRoot {
		const root = get('component').attachShadow({ mode: 'open' });
		root.innerHTML = html;
		return root;
	}

	beforeEach(() => {
		host = document.body.appendChild(document.createElement('div'));
		host.innerHTML = `
			<button id="first"></button>
			<button id="anchor" tabindex="-1"></button>
			<div id="popup"><button id="inside"></button></div>
			<div id="component"></div>
			<button id="last"></button>
		`;
	});

	afterEach(() => {
		host.remove();
	});

	it('is found by position when the anchor is not tabbable itself, past the popup', () => {
		expect(brnTabbableBeside(get('anchor'), 1, get('popup'))).toBe(get('last'));
		expect(brnTabbableBeside(get('anchor'), -1, get('popup'))).toBe(get('first'));
	});

	it('is at the other end of the page when there is none on that side', () => {
		const last = document.body.appendChild(document.createElement('button'));
		const first = document.createElement('button');
		document.body.prepend(first);
		expect(brnTabbableBeside(last, 1, null)).toBe(first);
		expect(brnTabbableBeside(first, -1, null)).toBe(last);
		first.remove();
		last.remove();
	});

	it('is one that can take the focus, past hidden inputs and invisible elements', () => {
		get('component').innerHTML = `
			<input type="hidden" />
			<div style="display: none"><button></button></div>
			<button style="visibility: hidden"></button>
			<button id="visible"></button>
		`;
		expect(brnTabbableBeside(get('anchor'), 1, get('popup'))).toBe(get('visible'));
	});

	it('is in the shadow root of the anchor first', () => {
		const root = shadowRoot('<button id="before"></button><button id="here"></button><button id="next"></button>');
		expect(brnTabbableBeside(get('here', root), 1, null)).toBe(get('next', root));
		expect(brnTabbableBeside(get('here', root), -1, null)).toBe(get('before', root));
	});

	it('is beside the shadow host when the shadow root has none on that side', () => {
		const root = shadowRoot('<button id="here"></button>');
		expect(brnTabbableBeside(get('here', root), 1, null)).toBe(get('last'));
		expect(brnTabbableBeside(get('here', root), -1, get('popup'))).toBe(get('first'));
	});
});
