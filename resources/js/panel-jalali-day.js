import '../css/jalali-calendar.css';
import {
    gregorianDateToJalali, jalaliDateToGregorian, jalaliMonthInfo,
    shiftJalaliMonth, toPersianDigits, JALALI_WEEKDAYS,
} from './date-utils.js';

class JalaliDay extends HTMLElement {
    connectedCallback() {
        if (this.querySelector('details')) return;
        const input = this.querySelector('input');
        const details = document.createElement('details');
        details.innerHTML = `<summary class="jalali-picker-trigger"></summary>
            <div class="jalali-calendar-popover">
                <div class="jalali-calendar-heading">
                    <button type="button" aria-label="ماه قبل">‹</button><strong aria-live="polite"></strong>
                    <button type="button" aria-label="ماه بعد">›</button>
                </div>
                <div class="jalali-calendar-weekdays">${JALALI_WEEKDAYS.map(day => '<span>' + day + '</span>').join('')}</div>
                <div class="jalali-calendar-days"></div>
            </div>`;
        this.append(details);
        const summary = details.querySelector('summary');
        const days = details.querySelector('.jalali-calendar-days');
        const [previous, next] = details.querySelectorAll('.jalali-calendar-heading button');
        let year, month;
        const updateLabel = () => {
            summary.textContent = this.dataset.label + ' · ' + toPersianDigits(gregorianDateToJalali(input.value));
        };
        const render = () => {
            const info = jalaliMonthInfo(year, month);
            details.querySelector('strong').textContent = info.monthName + ' ' + toPersianDigits(year);
            days.replaceChildren();
            for (let i = 0; i < info.startOffset; i++) days.append(document.createElement('span'));
            for (let day = 1; day <= info.daysInMonth; day++) {
                const date = jalaliDateToGregorian(year + '/' + month + '/' + day);
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'jalali-calendar-day';
                button.textContent = toPersianDigits(day);
                button.disabled = Boolean(this.dataset.min && date < this.dataset.min);
                button.classList.toggle('is-selected', date === input.value);
                button.setAttribute('aria-pressed', String(date === input.value));
                button.onclick = () => {
                    input.value = date;
                    updateLabel();
                    details.open = false;
                    summary.focus();
                    input.dispatchEvent(new Event('change', {bubbles: true}));
                };
                days.append(button);
            }
        };
        details.ontoggle = () => {
            if (!details.open) return;
            [year, month] = gregorianDateToJalali(input.value).split('/').map(Number);
            render();
        };
        const move = delta => {
            ({year, month} = shiftJalaliMonth(year, month, delta));
            render();
        };
        previous.onclick = () => move(-1);
        next.onclick = () => move(1);
        details.onkeydown = event => {
            if (event.key === 'Escape') { details.open = false; summary.focus(); }
        };
        details.onfocusout = event => {
            if (event.relatedTarget && !details.contains(event.relatedTarget)) details.open = false;
        };
        updateLabel();
    }
}
customElements.define('jalali-day', JalaliDay);
