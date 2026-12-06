import { currentJalaliDate, jalaliDateToGregorian, shiftJalaliMonth, JALALI_MONTH_NAMES, toPersianDigits } from '../date-utils.js';

const pad = value => String(value).padStart(2, '0');

function previousDay(isoDate) {
    const date = new Date(`${isoDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - 1);
    return date.toISOString().slice(0, 10);
}

/** The latest `count` Jalali months, newest first, as Gregorian from/to dates. */
export function recentMonths(count = 6, today = currentJalaliDate()) {
    const [year, month] = today.split('/').map(Number);
    return Array.from({ length: count }, (_, index) => {
        const { year: y, month: m } = shiftJalaliMonth(year, month, -index);
        const next = shiftJalaliMonth(y, m, 1);
        return {
            key: `${y}-${pad(m)}`,
            label: `${JALALI_MONTH_NAMES[m - 1]} ${toPersianDigits(y)}`,
            from: jalaliDateToGregorian(`${y}/${pad(m)}/01`),
            to: previousDay(jalaliDateToGregorian(`${next.year}/${pad(next.month)}/01`)),
        };
    });
}
