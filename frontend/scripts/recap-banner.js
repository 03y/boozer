/* Recap banner for the index page.
 *
 * - From 1 December: counts down to the recap release on 25 December.
 * - Once released and generated: links to recap.html, until the end of January.
 * - Rest of the year: hidden.
 *
 * Uses the device's date, like recap.js. Keep the release date in step with
 * RECAP_RELEASE there.
 */
(() => {
    "use strict";

    const RELEASE = { month: 11, day: 25 }; // 25 December (months are 0-based)
    const RETRY_MS = 5 * 60 * 1000;

    // The recap is imported by hand, so it may not be there on release.
    async function isRecapReady(year) {
        try {
            const response = await fetch(`${API_BASE_URL}/recaps/${year}`);
            if (!response.ok) return false;
            const data = await response.json();
            return Boolean(data) && !data.error; // missing recaps are a 200 with an error
        } catch {
            return false;
        }
    }

    function formatCountdown(ms) {
        const total = Math.ceil(ms / 1000);
        const pad = (n) => String(n).padStart(2, "0");
        const days = Math.floor(total / 86400);
        const hours = pad(Math.floor(total / 3600) % 24);
        const minutes = pad(Math.floor(total / 60) % 60);
        const seconds = pad(total % 60);
        return `${days > 0 ? `${days}d ` : ""}${hours}h ${minutes}m ${seconds}s`;
    }

    async function update(banner) {
        const now = new Date();
        const month = now.getMonth();
        if (month !== 0 && month !== 11) {
            banner.hidden = true;
            return;
        }

        // In January the latest recap is last year's.
        const year = month === 0 ? now.getFullYear() - 1 : now.getFullYear();
        const remaining = new Date(year, RELEASE.month, RELEASE.day) - now;

        if (remaining > 0) {
            let timer = banner.querySelector(".recap-countdown");
            if (!timer) {
                timer = document.createElement("strong");
                timer.className = "recap-countdown";
                timer.setAttribute("role", "timer");
                banner.replaceChildren(`🎄 Your ${year} recap is ready in `, timer);
            }
            timer.textContent = formatCountdown(remaining);
            banner.hidden = false;
            // Tick just after the next whole second
            setTimeout(() => update(banner), (remaining % 1000) || 1000);
            return;
        }

        if (await isRecapReady(year)) {
            const link = document.createElement("a");
            link.href = "./recap.html";
            link.textContent = `🎉 Your ${year} recap is here! View it now →`;
            banner.replaceChildren(link);
        } else {
            banner.replaceChildren(`🍺 Your ${year} recap is still being poured. Check back soon!`);
            setTimeout(() => update(banner), RETRY_MS);
        }
        banner.hidden = false;
    }

    document.addEventListener("DOMContentLoaded", () => {
        const banner = document.getElementById("recap-banner");
        if (banner) update(banner);
    });
})();
