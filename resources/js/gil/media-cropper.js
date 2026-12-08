export const ratioFor = slot => slot === 'brand_logo' ? 1 : /product|food|menu_item/.test(slot) ? 4 / 3 : /gallery|story|tile/.test(slot) ? 4 / 5 : 16 / 9;

function loadImage(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => resolve({ image, url });
        image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('خواندن تصویر انتخاب‌شده ممکن نشد.')); };
        image.src = url;
    });
}

export async function openImageCropper(file, slot) {
    if (!(file instanceof File) || !file.type.startsWith('image/')) throw new Error('فایل تصویر معتبر نیست.');
    const { image, url } = await loadImage(file);
    let aspect = image.naturalWidth / image.naturalHeight;
    const dialog = document.createElement('dialog');
    dialog.className = 'gil-image-cropper';
    dialog.innerHTML = `
        <form method="dialog" class="gil-cropper-shell">
            <header><div><b>تنظیم کادر تصویر</b><small>برای جابه‌جایی، تصویر را با لمس یا ماوس بکش؛ برای بزرگ‌نمایی از اسلایدر استفاده کن.</small></div><button class="gil-crop-close" value="cancel" aria-label="بستن">×</button></header>
            <label>نسبت تصویر <select class="gil-crop-ratio"><option value="original">اصلی (بدون برش)</option><option value="1">۱:۱</option><option value="1.3333333333">۴:۳</option><option value="0.8">۴:۵</option><option value="1.7777777778">۱۶:۹</option></select></label><div class="gil-crop-stage"><canvas aria-label="پیش‌نمایش برش تصویر"></canvas></div>
            <label class="gil-crop-zoom">بزرگ‌نمایی <input type="range" min="1" max="3" step=".01" value="1"><output>۱×</output></label>
            <footer><button type="button" class="gil-crop-reset">بازنشانی</button><button type="button" class="gil-crop-cancel">انصراف</button><button type="button" class="gil-crop-save">استفاده از تصویر</button></footer>
        </form>`;
    document.body.append(dialog);
    const canvas = dialog.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const slider = dialog.querySelector('input[type="range"]');
    const output = dialog.querySelector('output');
    const stage = dialog.querySelector('.gil-crop-stage');
    const previewW = 900, previewH = Math.round(previewW / aspect);
    canvas.width = previewW;
    canvas.height = previewH;
    let zoom = 1, centerX = image.naturalWidth / 2, centerY = image.naturalHeight / 2;
    let baseW = Math.min(image.naturalWidth, image.naturalHeight * aspect);
    let baseH = baseW / aspect;
    const crop = () => {
        const width = Math.min(image.naturalWidth, baseW / zoom);
        const height = Math.min(image.naturalHeight, baseH / zoom);
        centerX = Math.max(width / 2, Math.min(image.naturalWidth - width / 2, centerX));
        centerY = Math.max(height / 2, Math.min(image.naturalHeight - height / 2, centerY));
        return { x: centerX - width / 2, y: centerY - height / 2, width, height };
    };
    const draw = () => {
        const c = crop();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, c.x, c.y, c.width, c.height, 0, 0, canvas.width, canvas.height);
        output.value = zoom.toFixed(2).replace(/\.?0+$/, '') + '×';
    };
    const ratio = dialog.querySelector('.gil-crop-ratio');
    const targetRatio = ratioFor(String(slot || 'product'));
    const targetOption = [...ratio.options].find(option => Math.abs(Number(option.value) - targetRatio) < 0.00001);
    if (targetOption) ratio.value = targetOption.value;
    const defaultRatio = ratio.value;
    const reset = () => { aspect = ratio.value === 'original' ? image.naturalWidth / image.naturalHeight : Number(ratio.value); baseW = Math.min(image.naturalWidth, image.naturalHeight * aspect); baseH = baseW / aspect; canvas.width = Math.max(1, Math.round(Math.min(900, 600 * aspect))); canvas.height = Math.max(1, Math.round(canvas.width / aspect)); zoom = 1; slider.value = '1'; centerX = image.naturalWidth / 2; centerY = image.naturalHeight / 2; draw(); };
    ratio.addEventListener('change', reset);
    dialog.querySelector('.gil-crop-reset').onclick = () => { ratio.value = defaultRatio; reset(); };
    stage.addEventListener('wheel', event => { event.preventDefault(); zoom = Math.max(1, Math.min(3, zoom * Math.exp(-event.deltaY * .002))); slider.value = String(zoom); draw(); }, {passive:false});
    let pointer = null;
    stage.addEventListener('pointerdown', event => {
        pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, cx: centerX, cy: centerY };
        stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointermove', event => {
        if (!pointer || pointer.id !== event.pointerId) return;
        const rect = canvas.getBoundingClientRect();
        const c = crop();
        centerX = pointer.cx - (event.clientX - pointer.x) * c.width / rect.width;
        centerY = pointer.cy - (event.clientY - pointer.y) * c.height / rect.height;
        draw();
    });
    const stop = () => { pointer = null; };
    stage.addEventListener('pointerup', stop);
    stage.addEventListener('pointercancel', stop);
    slider.addEventListener('input', () => { zoom = Number(slider.value); draw(); });
    dialog.querySelector('.gil-crop-cancel').addEventListener('click', () => dialog.close('cancel'));
    dialog.querySelector('.gil-crop-close').addEventListener('click', () => dialog.close('cancel'));
    reset();
    dialog.showModal();
    dialog.querySelector('.gil-crop-save').addEventListener('click', () => dialog.close('save'));
    const result = await new Promise(resolve => {
        dialog.addEventListener('close', async () => {
            if (dialog.returnValue !== 'save') { resolve(null); return; }
            if (ratio.value === 'original' && zoom === 1) { resolve(file); return; }
            const c = crop();
            const out = document.createElement('canvas');
            out.width = Math.max(1, Math.round(c.width));
            out.height = Math.max(1, Math.round(c.height));
            out.getContext('2d').drawImage(image, c.x, c.y, c.width, c.height, 0, 0, out.width, out.height);
            out.toBlob(blob => resolve(blob ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '-cropped.jpg', { type: 'image/jpeg', lastModified: Date.now() }) : null), 'image/jpeg', .94);
        }, { once: true });
    });
    // The crop result keeps the source crop's native pixel dimensions.
    URL.revokeObjectURL(url);
    dialog.remove();
    if (!result) return null;
    return result;
}
