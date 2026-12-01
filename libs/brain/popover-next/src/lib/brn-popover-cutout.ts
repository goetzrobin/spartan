interface Radius {
	readonly x: number;
	readonly y: number;
}

export interface BrnCutoutRadii {
	readonly topLeft: string;
	readonly topRight: string;
	readonly bottomRight: string;
	readonly bottomLeft: string;
}

function length(value: string, size: number): number {
	const number = Number.parseFloat(value);
	if (Number.isNaN(number)) return 0;
	return value.endsWith('%') ? (number / 100) * size : number;
}

function radius(value: string, width: number, height: number): Radius {
	const [x = '0', y = x] = value.trim().split(/\s+/);
	return { x: length(x, width), y: length(y, height) };
}

function fit(sum: number, side: number): number {
	return sum > side ? side / sum : 1;
}

export function brnCutoutPath(rect: DOMRectReadOnly, radii: BrnCutoutRadii, width: number, height: number): string {
	const { left, top, right, bottom } = rect;
	const tl = radius(radii.topLeft, rect.width, rect.height);
	const tr = radius(radii.topRight, rect.width, rect.height);
	const br = radius(radii.bottomRight, rect.width, rect.height);
	const bl = radius(radii.bottomLeft, rect.width, rect.height);
	const scale = Math.min(
		fit(tl.x + tr.x, rect.width),
		fit(bl.x + br.x, rect.width),
		fit(tl.y + bl.y, rect.height),
		fit(tr.y + br.y, rect.height),
	);
	const scaled = ({ x, y }: Radius): Radius => ({ x: x * scale, y: y * scale });
	const [a, b, c, d] = [scaled(tl), scaled(tr), scaled(br), scaled(bl)];
	const screen = `M0 0H${width}V${height}H0Z`;
	const hole = [
		`M${left + a.x} ${top}H${right - b.x}`,
		`A${b.x} ${b.y} 0 0 1 ${right} ${top + b.y}V${bottom - c.y}`,
		`A${c.x} ${c.y} 0 0 1 ${right - c.x} ${bottom}H${left + d.x}`,
		`A${d.x} ${d.y} 0 0 1 ${left} ${bottom - d.y}V${top + a.y}`,
		`A${a.x} ${a.y} 0 0 1 ${left + a.x} ${top}Z`,
	].join('');
	return `path(evenodd, "${screen}${hole}")`;
}
