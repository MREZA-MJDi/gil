import React from 'react';

const paths = {
    overview: 'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',
    pos: 'M5 3h14v10H5z M12 13v4 M4 17h16l1 4H3z',
    orders: 'M5 3h14v18l-3-2-4 2-4-2-3 2z M8 8h8 M8 12h6',
    menu: 'M4 3v6q0 4 4 4t4-4V3 M8 3v18 M19 3q-5 5-4 11h4 M19 3v18',
    inventory: 'M3 7l9-4 9 4v11l-9 4-9-4z M3 7l9 4 9-4 M12 11v11',
    recipes: 'M6 14a4 4 0 0 1-1-8 5 5 0 0 1 9-2 5 5 0 1 1 4 10v6H6z M7 16h10',
    tables: 'M4 8h16v8H4z M6 16v4 M18 16v4 M8 5h8',
    reservations: 'M3 6h18v15H3z M7 3v6 M17 3v6 M3 11h18 M8 15h3',
    customers: 'M3 4h18v13H9l-6 4z M7 9h10 M7 13h6',
    expenses: 'M3 7h17v13H3z M3 7l13-4v4 M15 11h6v5h-6z',
    reports: 'M3 3v18h18 M7 17v-5 M12 17V7 M17 17v-8',
    settings: 'M3 6h7m5 0h6 M3 12h12m4 0h2 M3 18h3m5 0h10 M10 3v6 M15 9v6 M7 15v6',
    media: 'M3 4h18v16H3z M4 18l6-6 4 4 3-4 4 5 M7 8h1',
};

export default function ModuleIcon({ name }) {
    return <svg className="ui-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
