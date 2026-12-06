// Each destination corresponds to an existing server-backed operation.
export const sections = [
    { title: 'عملیات', items: [
        ['overview', 'نمای کلی', '◫'], ['pos', 'صندوق و شیفت', '▣'], ['orders', 'سفارش‌ها', '▤'],
        ['tables', 'میزها و QR', '▦'], ['reservations', 'رزروها', '◷'], ['kitchen','آشپزخانه','♨'], ['qr','منوی QR','▦'],
    ] },
    { title: 'منو و انبار', items: [
        ['menu', 'منو و محصولات', '♨'], ['inventory', 'موجودی و انبار', '▧'], ['recipes', 'رسپی و مواد اولیه', '≡'],
    ] },
    { title: 'مدیریت', items: [
        ['feedback', 'بازخورد مشتریان', '☆'], ['expenses', 'هزینه‌ها', '↗'], ['reports', 'گزارش‌ها', '▥'],
        ['settings', 'تنظیمات', '⚙'], ['media', 'رسانه سایت', '▧'],
    ] },
];

export const destinations = new Map(sections.flatMap(group => group.items.map(([id, label, icon]) => [id, { id, label, icon }])));
