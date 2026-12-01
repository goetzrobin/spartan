import { Popover } from '@base-ui/react/popover';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const css = `
.place-center { display: flex; justify-content: center; gap: 200px; padding-top: 300px; }
.place-bottom { position: fixed; bottom: 8px; left: 300px; }
.place-right { position: fixed; top: 300px; right: 8px; }
.tall { height: 3000px; }
.panel { position: relative; z-index: 50; width: 240px; padding: 12px; background: white; border: 1px solid #999; transition: opacity 150ms; box-sizing: content-box; }
.panel[data-starting-style], .panel[data-ending-style], .panel[data-enter], .panel[data-exit] { opacity: 0; }
.inner { position: relative; z-index: 60; width: 160px; padding: 8px; background: #eef; border: 1px solid #99c; }
.arrow { width: 10px; height: 10px; background: #999; }
`;

const defaults = {
	side: 'bottom', align: 'center', sideOffset: 4, modal: undefined, place: 'center', keepMounted: false,
	controlled: false, tall: false, dir: 'ltr', disabled: false, autofocus: false, notitle: false, hover: false,
	arrow: false, twoTriggers: false,
};

function coerce(value, current) {
	if (typeof current === 'string') return value;
	if (typeof current === 'boolean') return value === 'true';
	if (typeof current === 'number') return Number(value);
	if (value === 'true') return true;
	if (value === 'false') return false;
	if (value !== '' && !Number.isNaN(Number(value))) return Number(value);
	return value;
}

function readArgs() {
	const args = { ...defaults };
	const raw = new URLSearchParams(location.search).get('args');
	if (!raw) return args;
	for (const pair of raw.split(';')) {
		const at = pair.indexOf(':');
		if (at < 1) continue;
		const key = pair.slice(0, at);
		if (!(key in defaults)) throw new Error(`Test page does not take the arg "${key}".`);
		args[key] = coerce(pair.slice(at + 1), args[key]);
	}
	return args;
}

function Body({ a }) {
	return (
		<>
			{a.notitle ? (
				<p data-t="desc">Set the dimensions.</p>
			) : (
				<>
					<Popover.Title data-t="title">Dimensions</Popover.Title>
					<Popover.Description data-t="desc">Set the dimensions.</Popover.Description>
				</>
			)}
			{a.autofocus && <input data-t="auto" autoFocus />}
			<input data-t="first" />
			<Popover.Root>
				<Popover.Trigger data-t="inner-trigger">Inner</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner sideOffset={4}>
						<Popover.Popup data-t="inner-popup" className="inner">
							<button data-t="inner-btn">Inner action</button>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
			<Popover.Close data-t="close">Close</Popover.Close>
			<button data-t="last">Last</button>
			{a.arrow && <Popover.Arrow data-t="arrow" className="arrow" />}
		</>
	);
}

function App() {
	const [a] = useState(readArgs);
	const [outside, setOutside] = useState(0);
	const [changes, setChanges] = useState(0);
	const [ready, setReady] = useState(false);
	useEffect(() => setReady(true), []);
	const positioner = { side: a.side, align: a.align, sideOffset: a.sideOffset };
	const triggerProps = a.hover ? { openOnHover: true, delay: 100, closeDelay: 100 } : {};

	return (
		<div data-test-ready={ready ? '' : undefined}>
			<style>{css}</style>
			<div className={a.tall ? 'tall' : undefined} dir={a.dir}>
				<div className={`place-${a.place}`}>
					{a.controlled ? (
						<Popover.Root open={false} onOpenChange={() => setChanges((c) => c + 1)}>
							<Popover.Trigger data-t="trigger">Open</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner {...positioner}>
									<Popover.Popup data-t="popup" className="panel"><p>never</p></Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					) : (
						<Popover.Root modal={a.modal ?? false}>
							<Popover.Trigger data-t="trigger" disabled={a.disabled} {...triggerProps}>Open</Popover.Trigger>
							{a.twoTriggers && <Popover.Trigger data-t="trigger2">Open 2</Popover.Trigger>}
							<Popover.Portal keepMounted={a.keepMounted}>
								<Popover.Positioner {...positioner}>
									<Popover.Popup data-t="popup" className="panel">
										<Body a={a} />
									</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					)}
				</div>
				<button data-t="outside" onClick={() => setOutside((n) => n + 1)}>Outside</button>
				<p data-t="counts">outside={outside} changes={changes}</p>
				<div style={{ marginTop: 40 }}>
					<Popover.Root>
						<Popover.Trigger data-t="div-trigger" nativeButton={false} render={<div />}>Card trigger</Popover.Trigger>
						<Popover.Portal>
							<Popover.Positioner sideOffset={4}>
								<Popover.Popup data-t="div-popup" className="panel">
									<p>Card popup</p>
									<button data-t="div-btn">Ok</button>
								</Popover.Popup>
							</Popover.Positioner>
						</Popover.Portal>
					</Popover.Root>
				</div>
			</div>
		</div>
	);
}

createRoot(document.getElementById('root')).render(<App />);
