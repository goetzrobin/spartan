const ONES = ['', '፩', '፪', '፫', '፬', '፭', '፮', '፯', '፰', '፱'];
const TENS = ['', '፲', '፳', '፴', '፵', '፶', '፷', '፸', '፹', '፺'];
const HUNDRED = '፻';
const TEN_THOUSAND = '፼';

function group(value: number, size: number, sign: string): string {
	const count = Math.floor(value / size);
	if (count === 0) return '';
	return count === 1 ? sign : `${positive(count)}${sign}`;
}

function positive(value: number): string {
	const underTenThousand = value % 10000;
	const underHundred = underTenThousand % 100;
	return [
		group(value, 10000, TEN_THOUSAND),
		group(underTenThousand, 100, HUNDRED),
		TENS[Math.floor(underHundred / 10)],
		ONES[underHundred % 10],
	].join('');
}

export function brnEthiopicNumerals(value: number): string {
	if (!Number.isInteger(value)) {
		throw new RangeError(
			`${value} has no Ethiopic numeral. Ethiopic numerals write whole numbers only. Fix: pass a whole number as \`value\`.`,
		);
	}
	if (value === 0) return '-';
	return value < 0 ? `-${positive(-value)}` : positive(value);
}
