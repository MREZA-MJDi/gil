import '../css/app.css';
import './public-site.js';

const menu = document.querySelector('[data-menu]');
if (menu) {
    let category = 'all';
    const cards = [...menu.querySelectorAll('[data-cat]')];
    const search = menu.querySelector('[data-search]');
    const applyFilters = () => {
        const query = (search?.value || '').trim().toLocaleLowerCase('fa');
        cards.forEach(card => {
            const matchesCategory = category === 'all' || card.dataset.cat === category;
            const matchesQuery = !query || card.textContent.toLocaleLowerCase('fa').includes(query);
            card.hidden = !(matchesCategory && matchesQuery);
        });
        menu.querySelectorAll('.menu-category').forEach(section => {
            section.hidden = !section.querySelector('[data-cat]:not([hidden])');
        });
    };
    menu.querySelector('[data-filters]')?.addEventListener('click', event => {
        const button = event.target.closest('[data-filter]');
        if (!button) return;
        category = button.dataset.filter;
        menu.querySelectorAll('[data-filter]').forEach(item => {
            item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
        });
        applyFilters();
    });
    search?.addEventListener('input', applyFilters);
}
