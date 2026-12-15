// ==UserScript==
// @name         Notion Bullet Alignment Fix
// @namespace    notion-custom
// @version      1.0
// @description  箇条書き記号を最初の行の中央に配置
// @match        https://www.notion.so/*
// @match        https://notion.so/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(() => {
    'use strict';

    const BLOCK = '.notion-bulleted_list-block';
    const MARKER = '.notion-list-item-box-left';
    const TEXT = '[data-content-editable-leaf="true"]';

    // 本文の最初の行の描画範囲を取得
    function getFirstLineRect(element) {
        const range = document.createRange();
        range.selectNodeContents(element);

        const rects = Array.from(range.getClientRects())
            .filter(r => r.width > 0 && r.height > 0);

        if (!rects.length) return null;

        const first = rects[0];
        const center = (first.top + first.bottom) / 2;

        let top = first.top;
        let bottom = first.bottom;

        for (const rect of rects) {
            // 最初の行と垂直方向に重なる要素を抽出
            if (rect.top <= center && rect.bottom >= center) {
                top = Math.min(top, rect.top);
                bottom = Math.max(bottom, rect.bottom);
            }
        }

        return { top, bottom };
    }

    // 箇条書き記号の位置を調整
    function adjustMarker(marker) {
        const row = marker.parentElement;
        const body = marker.nextElementSibling;
        const text = body?.querySelector(TEXT);

        if (!row || !text) return;

        const line = getFirstLineRect(text);
        if (!line) return;

        const rowRect = row.getBoundingClientRect();

        const center =
            (line.top + line.bottom) / 2 - rowRect.top;

        const height = Math.max(0, center * 2);
        const value = `${height.toFixed(2)}px`;

        if (marker.style.getPropertyValue('height') !== value) {
            marker.style.setProperty(
                'height', value, 'important'
            );
        }
    }

    const observed = new WeakSet();

    const resizeObserver = new ResizeObserver(schedule);

    function update() {
        document
            .querySelectorAll(`${BLOCK} ${MARKER}`)
            .forEach(marker => {
                adjustMarker(marker);

                const body = marker.nextElementSibling;
                const text = body?.querySelector(TEXT);

                if (text && !observed.has(text)) {
                    resizeObserver.observe(text);
                    observed.add(text);
                }
            });
    }

    // 更新処理を1フレームに集約
    let scheduled = false;

    function schedule() {
        if (scheduled) return;

        scheduled = true;

        requestAnimationFrame(() => {
            scheduled = false;
            update();
        });
    }

    // Notionの動的なDOM更新を監視
    const mutationObserver = new MutationObserver(schedule);

    mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
    });

    window.addEventListener('resize', schedule);

    document.fonts.ready.then(schedule);

    schedule();
})();