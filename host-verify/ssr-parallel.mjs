globalThis.__noShadow = true;
globalThis.__mode = 'wrap';
for (const v of ['keep', 'mixed', 'packed']) {
	const { render } = await import(`./dist/brk-${v}-ssr/main.mjs`);
	const doc = '<html><head></head><body><app-root></app-root></body></html>';
	const one = await render(doc);
	const many = await Promise.all(Array.from({ length: 20 }, () => render(doc)));
	const h0 = process.memoryUsage().heapUsed;
	for (let i = 0; i < 200; i++) await render(doc);
	globalThis.gc?.();
	console.log(
		v,
		'20 parallel renders equal:',
		many.every((h) => h === one),
		'heap growth over 200 renders MB',
		((process.memoryUsage().heapUsed - h0) / 1e6).toFixed(1),
	);
}
