/* Boozer year recap: a lightweight "stories" viewer.
 *
 * - Tap right / left side of the card (or swipe) to move forward / back.
 * - Press and hold to pause, release to resume.
 * - Arrow keys + space on desktop.
 * - Card SVGs are fetched once, cached, and inlined into a shadow root so
 *   their embedded label fonts render and their class names cannot clash.
 * - Charts are plain HTML/CSS, so no chart library is downloaded.
 */
(() => {
    "use strict";

    // Recaps go live on Christmas Day. Before 25 Dec the latest recap is last
    // year's; from 25 Dec onwards it is this year's. Uses the device's date.
    const FIRST_RECAP_YEAR = 2025;
    const RECAP_RELEASE = { month: 11, day: 25 }; // 25 December (months are 0-based)
    // Year-on-year changes (personal and global) and variety percentile only
    // exist in recaps from this year on.
    const EXTRA_STATS_YEAR = 2026;
    const SLIDE_MS = 7000;
    const CHART_SLIDE_MS = 9000;
    const HOLD_MS = 180;
    const SWIPE_PX = 45;

    const COLOURS = {
        red: "#d52e39",
        yellow: "#ffcf38",
        green: "#6bb86a",
        lightblue: "#7fccdc",
        blue: "#3456a3",
        orange: "#e04c25",
    };

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
    ).matches;

    const $ = (id) => document.getElementById(id);
    const root = $("recap");
    const card = $("recap-card");
    const slidesEl = $("recap-slides");
    const progressEl = $("recap-progress");
    const statusEl = $("recap-status");
    const counterEl = $("recap-counter");
    const yearsEl = $("recap-years");
    const pauseBtn = $("recap-pause");
    const prevBtn = $("recap-prev");
    const nextBtn = $("recap-next");

    /* ---------- tiny DOM helper ------------------------------------------ */

    // h("p", { class: "x", style: { "--i": 1 } }, "text", child, ...)
    function h(tag, attrs, ...children) {
        const el = document.createElement(tag);
        for (const [key, value] of Object.entries(attrs || {})) {
            if (value == null || value === false) continue;
            if (key === "style") {
                for (const [prop, v] of Object.entries(value)) {
                    el.style.setProperty(prop, v);
                }
            } else if (key.startsWith("on")) {
                el.addEventListener(key.slice(2), value);
            } else {
                el.setAttribute(key, value === true ? "" : value);
            }
        }
        for (const child of children.flat()) {
            if (child == null || child === false) continue;
            el.append(child instanceof Node ? child : String(child));
        }
        return el;
    }

    const fmt = (n) => Number(n || 0).toLocaleString();

    function accent(text, colour) {
        return h("span", { class: `small-accent highlight-${colour}` }, text);
    }

    // A big counted-up number (or word) sized so it never overflows the card.
    // `size` lets several words share the size of the longest one.
    function big(value, colour, { count = true, size: sizeAs } = {}) {
        const text = count ? fmt(value) : String(value);
        const chars = String(sizeAs ?? text).length;
        const size = Math.min(17, 62 / Math.max(chars * 0.8, 1));
        return h(
            "span",
            {
                class: `big reveal highlight-${colour}`,
                style: { "--big-size": `${size.toFixed(2)}cqw` },
                "data-count": count ? Number(value) || 0 : null,
            },
            text,
        );
    }

    function line(cls, i, ...children) {
        return h("p", { class: `${cls} reveal`, style: { "--i": i } }, ...children);
    }

    /* ---------- charts ---------------------------------------------------- */

    function emptyChart(message) {
        return h("p", { class: "chart-empty reveal", style: { "--i": 1 } }, message);
    }

    function itemBars(items, palette) {
        const top = items.slice(0, 5);
        if (!top.length) return emptyChart("No items logged yet.");
        const max = Math.max(...top.map((i) => i.consumptions), 1);
        return h(
            "ol",
            { class: "chart hbars" },
            top.map((item, i) =>
                h(
                    "li",
                    { class: "hbar reveal", style: { "--i": i + 1 } },
                    h("span", { class: "hbar-rank" }, i + 1),
                    h(
                        "div",
                        { class: "hbar-body" },
                        h(
                            "div",
                            { class: "hbar-label" },
                            h("span", { class: "hbar-name", title: item.name }, item.name),
                            h("span", { class: "hbar-value" }, fmt(item.consumptions)),
                        ),
                        h(
                            "div",
                            { class: "hbar-track" },
                            h("div", {
                                class: "bar-fill",
                                style: {
                                    "--w": `${(item.consumptions / max) * 100}%`,
                                    "--c": palette[i % palette.length],
                                    "--i": i,
                                },
                            }),
                        ),
                    ),
                ),
            ),
        );
    }

    function categoryDonut(categories, palette) {
        const sorted = [...categories].sort((a, b) => b.consumptions - a.consumptions);
        const total = sorted.reduce((sum, c) => sum + c.consumptions, 0);
        if (!total) return emptyChart("No categories yet.");

        // Top 4 + "Other" keeps the legend readable on a small card.
        let slices = sorted.slice(0, 5).map((c) => ({
            name: c.category,
            value: c.consumptions,
        }));
        if (sorted.length > 5) {
            slices = slices.slice(0, 4);
            const rest = sorted.slice(4).reduce((s, c) => s + c.consumptions, 0);
            slices.push({ name: "Other", value: rest });
        }

        let acc = 0;
        const stops = slices.map((s, i) => {
            const from = (acc / total) * 100;
            acc += s.value;
            const to = (acc / total) * 100;
            return `${palette[i % palette.length]} ${from}% ${to}%`;
        });

        return h(
            "div",
            { class: "chart donut-wrap" },
            h(
                "div",
                {
                    class: "donut",
                    role: "img",
                    "aria-label": slices
                        .map((s) => `${s.name}: ${Math.round((s.value / total) * 100)}%`)
                        .join(", "),
                    style: { "--donut": `conic-gradient(${stops.join(", ")})` },
                },
                h(
                    "div",
                    { class: "donut-center" },
                    fmt(categories.length),
                    h("small", {}, categories.length === 1 ? "category" : "categories"),
                ),
            ),
            h(
                "ul",
                { class: "legend" },
                slices.map((s, i) =>
                    h(
                        "li",
                        { class: "reveal", style: { "--i": i + 2 } },
                        h("span", {
                            class: "swatch",
                            style: { "--c": palette[i % palette.length] },
                        }),
                        h("span", { class: "name", title: s.name }, s.name),
                        h("span", { class: "pct" }, `${Math.round((s.value / total) * 100)}%`),
                    ),
                ),
            ),
        );
    }

    function dayColumns(days, palette, topDay) {
        const entries = Object.entries(days || {});
        const max = Math.max(...entries.map(([, v]) => v), 1);
        return h(
            "div",
            { class: "chart vbars", style: { "--n": entries.length || 7 } },
            entries.map(([day, value], i) =>
                h(
                    "div",
                    {
                        class: `vbar${day === topDay ? " is-top" : ""}`,
                        "aria-label": `${day}: ${value}`,
                    },
                    h("span", { class: "vbar-value" }, fmt(value)),
                    h("div", {
                        class: "bar-fill",
                        style: {
                            "--h": `${(value / max) * 100}%`,
                            "--c": palette[i % palette.length],
                            "--i": i,
                        },
                    }),
                    h("span", { class: "vbar-label" }, day.slice(0, 3)),
                ),
            ),
        );
    }

    function weeklyHistogram(weeks) {
        if (!weeks.length) return emptyChart("No data yet.");
        const max = Math.max(...weeks.map((w) => w.consumptions), 1);
        const peakIndex = weeks.findIndex((w) => w.consumptions === max);
        const peak = weeks[peakIndex];
        return h(
            "div",
            { class: "chart histogram" },
            h(
                "div",
                {
                    class: "histogram-bars",
                    role: "img",
                    "aria-label": `Consumptions per week, peaking at ${max} in the week of ${formatDate(peak.week_start)}`,
                },
                weeks.map((w, i) =>
                    h("span", {
                        class: i === peakIndex ? "is-peak" : null,
                        style: { "--h": `${(w.consumptions / max) * 100}%`, "--i": i },
                    }),
                ),
            ),
            h(
                "div",
                { class: "histogram-axis" },
                h("span", {}, formatDate(weeks[0].week_start, { month: "short" })),
                h("span", {}, formatDate(weeks[weeks.length - 1].week_start, { month: "short" })),
            ),
            line(
                "chart-caption",
                3,
                "Busiest week: ",
                accent(fmt(max), "yellow"),
                ` (w/c ${formatDate(peak.week_start, { day: "numeric", month: "short" })})`,
            ),
        );
    }

    function formatDate(iso, opts = { day: "numeric", month: "short", year: "numeric" }) {
        const d = new Date(iso);
        return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString(undefined, opts);
    }

    function getTopDay(days) {
        let top = null;
        let best = 0;
        for (const [day, count] of Object.entries(days || {})) {
            if (count > best) {
                best = count;
                top = day;
            }
        }
        return top;
    }

    /* ---------- story definitions ---------------------------------------- */

    // `year_difference` is the percentage change from last year's count.
    function yearOnYearStory(year, consumptions) {
        const { consumption_count: count, previous_year_count: previous } = consumptions;
        const change = consumptions.year_difference;
        // With nothing logged last year there is no meaningful percentage.
        if (!previous || change == null) return null;

        const same = count === previous;
        return {
            card: "01",
            layout: "label",
            render: () => [
                same
                    ? line("headline", 0, "That's exactly the", big("Same", "red", { count: false }), "as last year")
                    : line(
                          "headline",
                          0,
                          "That's",
                          big(`${fmt(Math.abs(change))}%`, "red", { count: false }),
                          count > previous ? "more than last year" : "less than last year",
                      ),
                line("subline", 3, "You had ", accent(fmt(previous), "red"), ` in ${year - 1}`),
            ],
        };
    }

    // One-line version of the above for the global consumptions card.
    function globalYearOnYearLine(year, consumptions) {
        const { count, previous_year_count: previous, year_difference: change } =
            consumptions || {};
        if (!previous || change == null) return null;
        if (count === previous) return line("subline", 5, `Exactly the same as ${year - 1}!`);
        return line(
            "subline",
            5,
            "That's ",
            accent(`${fmt(Math.abs(change))}%`, "blue"),
            count > previous ? " more than the " : " less than the ",
            accent(fmt(previous), "blue"),
            ` in ${year - 1}`,
        );
    }

    function buildStories(year, user, recap, global) {
        const consumptions = recap.consumptions || {};
        const categories = recap.categories || [];
        const topItems = recap.top_items || [];
        const weekly = global.weekly_counts || [];
        const topDay = getTopDay(recap.days);
        const hasExtras = year >= EXTRA_STATS_YEAR;

        return [
            {
                card: "01",
                layout: "label",
                render: () => [
                    line("eyebrow", 0, `Hey ${user.username},`),
                    line("headline", 1, "Welcome to your", big("Recap", "red", { count: false })),
                    line(
                        "subline",
                        3,
                        "This is your summary of ",
                        accent(year, "red"),
                        " with ",
                        accent("Boozer", "red"),
                        ".",
                    ),
                ],
            },
            {
                card: "02",
                layout: "label",
                render: () => [
                    line(
                        "headline",
                        0,
                        "This year, you had",
                        big(consumptions.consumption_count, "yellow"),
                        consumptions.consumption_count === 1 ? "consumption" : "consumptions",
                    ),
                    consumptions.percentile != null &&
                        line(
                            "subline",
                            3,
                            "That puts you in the top ",
                            accent(`${consumptions.percentile}%`, "yellow"),
                            "!",
                        ),
                ],
            },
            hasExtras && yearOnYearStory(year, consumptions),
            {
                card: "03",
                layout: "label",
                render: () => [
                    line(
                        "headline",
                        0,
                        "You had",
                        big(consumptions.variety, "red"),
                        consumptions.variety === 1 ? "different item" : "different items",
                    ),
                    line(
                        "subline",
                        3,
                        "Over ",
                        accent(categories.length, "red"),
                        categories.length === 1 ? " category!" : " categories!",
                    ),
                    hasExtras &&
                        consumptions.variety_percentile != null &&
                        line(
                            "subline",
                            5,
                            "That puts you in the top ",
                            accent(`${consumptions.variety_percentile}%`, "red"),
                            " for variety!",
                        ),
                ],
            },
            {
                card: "07",
                layout: "plain",
                duration: CHART_SLIDE_MS,
                render: () => [
                    line("headline", 0, "Your top categories were..."),
                    categoryDonut(categories, [
                        COLOURS.yellow,
                        COLOURS.green,
                        COLOURS.lightblue,
                        COLOURS.blue,
                        COLOURS.orange,
                    ]),
                ],
            },
            {
                card: "11",
                layout: "plain",
                duration: CHART_SLIDE_MS,
                render: () => [
                    line(
                        "headline",
                        0,
                        "Your best day of the week was",
                        big(topDay ? topDay : "-", "yellow", { count: false }),
                    ),
                    dayColumns(
                        recap.days,
                        [COLOURS.yellow, COLOURS.green, COLOURS.lightblue, COLOURS.blue, COLOURS.orange],
                        topDay,
                    ),
                ],
            },
            {
                card: "06",
                layout: "plain",
                duration: CHART_SLIDE_MS,
                render: () => [
                    line("headline", 0, "Your top items"),
                    itemBars(topItems, [
                        COLOURS.red,
                        COLOURS.green,
                        COLOURS.lightblue,
                        COLOURS.blue,
                        COLOURS.orange,
                    ]),
                ],
            },
            {
                card: "08",
                layout: "label",
                render: () => [
                    line("headline", 0, "Now for the global", big("Recap", "yellow", { count: false })),
                    line(
                        "subline",
                        3,
                        "A summary for all ",
                        accent(fmt(global.users?.count), "yellow"),
                        " boozers in ",
                        accent(year, "yellow"),
                    ),
                ],
            },
            {
                card: "09",
                layout: "label",
                render: () => [
                    line(
                        "headline",
                        0,
                        "There were",
                        big(global.consumptions?.count, "blue"),
                        "consumptions",
                    ),
                    weekly.length > 0 &&
                        line("subline", 3, "Since ", accent(formatDate(weekly[0].week_start), "blue")),
                    hasExtras && globalYearOnYearLine(year, global.consumptions),
                ],
            },
            {
                card: "10",
                layout: "label",
                render: () => [
                    line("headline", 0, "We added", big(global.items?.count, "red"), hasExtras ? `new items in ${year}` : "new items"),
                    line("subline", 3, "Thank you!"),
                ],
            },
            {
                card: "11",
                layout: "plain",
                duration: CHART_SLIDE_MS,
                render: () => [
                    line("headline", 0, "Our progress"),
                    line("eyebrow", 1, "Consumptions per week"),
                    weeklyHistogram(weekly),
                ],
            },
            {
                card: "12",
                layout: "label",
                final: true,
                render: () => [
                    line(
                        "headline",
                        0,
                        big("Thank", "red", { count: false }),
                        big("You", "red", { count: false, size: "Thank" }),
                    ),
                    line("subline", 2, "For using Boozer."),
                    h(
                        "div",
                        { class: "recap-actions reveal", style: { "--i": 4 } },
                        h(
                            "button",
                            { type: "button", class: "recap-action primary", "data-action": "replay" },
                            "Watch again",
                        ),
                        hasRecap(year - 1) &&
                            h(
                                "button",
                                {
                                    type: "button",
                                    class: "recap-action",
                                    "data-action": "year",
                                    "data-year": year - 1,
                                },
                                `See ${year - 1}`,
                            ),
                        h("a", { class: "recap-action", href: "./index.html" }, "Leaderboard"),
                    ),
                ],
            },
        ].filter(Boolean);
    }

    /* ---------- SVG backgrounds ------------------------------------------ */

    const svgCache = new Map();

    function cardUrl(id) {
        return `images/Card Template-${id}.svg`;
    }

    function loadSvg(id) {
        if (!svgCache.has(id)) {
            svgCache.set(
                id,
                fetch(cardUrl(id))
                    .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
                    .catch(() => null),
            );
        }
        return svgCache.get(id);
    }

    function mountBackground(slide) {
        if (slide.bgMounted) return;
        slide.bgMounted = true;
        const host = slide.el.querySelector(".slide-bg");
        loadSvg(slide.card).then((markup) => {
            if (markup && host.attachShadow) {
                const shadow = host.attachShadow({ mode: "open" });
                shadow.innerHTML =
                    "<style>:host{display:block;position:absolute;inset:0}svg{display:block;width:100%;height:100%}</style>" +
                    markup.replace(/^<\?xml[^>]*>\s*/, "");
                const svg = shadow.querySelector("svg");
                if (svg) svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
            } else {
                host.append(h("img", { src: cardUrl(slide.card), alt: "", decoding: "async" }));
            }
        });
    }

    /* ---------- player ---------------------------------------------------- */

    let stories = [];
    let index = -1;
    let anim = null; // Web Animation driving the current progress bar
    let paused = false; // user-toggled pause (button / space)
    let holding = false; // press-and-hold pause
    let hidden = false; // tab in background

    function renderStories() {
        slidesEl.textContent = "";
        progressEl.textContent = "";
        stories.forEach((story, i) => {
            story.el = h(
                "article",
                {
                    class: `slide slide--${story.layout}`,
                    "aria-roledescription": "slide",
                    "aria-label": `${i + 1} of ${stories.length}`,
                    "aria-hidden": "true",
                },
                h("div", { class: "slide-bg", "aria-hidden": "true" }),
                h("div", { class: "slide-content" }, story.render()),
            );
            slidesEl.append(story.el);

            story.fill = h("div", { class: "fill" });
            progressEl.append(h("div", { class: "bar" }, story.fill));
        });
    }

    function isStopped() {
        return paused || holding || hidden;
    }

    function syncPlayback() {
        const stopped = isStopped();
        root.classList.toggle("is-paused", paused || holding);
        pauseBtn.setAttribute("aria-pressed", String(paused));
        pauseBtn.setAttribute("aria-label", paused ? "Play" : "Pause");
        if (!anim) return;
        if (stopped && anim.playState === "running") anim.pause();
        else if (!stopped && anim.playState === "paused") anim.play();
    }

    function show(next) {
        if (next < 0 || next >= stories.length || next === index) return;
        const prev = stories[index];
        index = next;
        const story = stories[index];

        // Make sure this and the following card backgrounds are on their way.
        mountBackground(story);
        if (stories[index + 1]) mountBackground(stories[index + 1]);

        if (prev) {
            prev.el.classList.remove("is-active");
            prev.el.setAttribute("aria-hidden", "true");
        }
        // Force a reflow so the entrance animations restart on revisits.
        void story.el.offsetWidth;
        story.el.classList.add("is-active");
        story.el.setAttribute("aria-hidden", "false");

        stories.forEach((s, i) => {
            s.fill.parentElement.classList.toggle("done", i < index);
        });

        counterEl.textContent = `${index + 1} / ${stories.length}`;
        prevBtn.disabled = index === 0;
        nextBtn.disabled = index === stories.length - 1;

        startTimer(story);
        countUp(story.el);
    }

    function startTimer(story) {
        if (anim) anim.cancel();
        const duration = story.duration || SLIDE_MS;
        anim = story.fill.animate(
            [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
            { duration, easing: "linear", fill: "forwards" },
        );
        anim.onfinish = () => {
            if (index < stories.length - 1) show(index + 1);
        };
        if (isStopped()) anim.pause();
    }

    function countUp(slideEl) {
        slideEl.querySelectorAll("[data-count]").forEach((el) => {
            const target = Number(el.dataset.count);
            if (reducedMotion || !target) {
                el.textContent = fmt(target);
                return;
            }
            const start = performance.now() + 150;
            const length = Math.min(1400, 500 + target * 2);
            const tick = (now) => {
                const t = Math.min(Math.max((now - start) / length, 0), 1);
                el.textContent = fmt(Math.round(target * (1 - Math.pow(1 - t, 3))));
                if (t < 1 && slideEl.classList.contains("is-active")) requestAnimationFrame(tick);
                else el.textContent = fmt(target);
            };
            el.textContent = "0";
            requestAnimationFrame(tick);
        });
    }

    const next = () => show(index + 1);
    const prev = () => (index === 0 ? startTimer(stories[0]) : show(index - 1));

    function markInteracted() {
        root.classList.add("has-interacted");
    }

    /* ---------- input ----------------------------------------------------- */

    function bindInput() {
        let down = null;
        let holdTimer = 0;

        card.addEventListener("pointerdown", (e) => {
            if (e.button !== 0 || e.target.closest("a, button")) return;
            down = { x: e.clientX, y: e.clientY, id: e.pointerId };
            holdTimer = setTimeout(() => {
                holding = true;
                syncPlayback();
            }, HOLD_MS);
        });

        const release = (e, cancelled) => {
            if (!down || e.pointerId !== down.id) return;
            clearTimeout(holdTimer);
            const dx = e.clientX - down.x;
            const dy = e.clientY - down.y;
            const wasHolding = holding;
            down = null;
            holding = false;
            syncPlayback();
            if (cancelled) return;

            markInteracted();
            if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
                dx < 0 ? next() : prev();
            } else if (!wasHolding && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
                const rect = card.getBoundingClientRect();
                e.clientX - rect.left < rect.width * 0.3 ? prev() : next();
            }
        };

        card.addEventListener("pointerup", (e) => release(e, false));
        card.addEventListener("pointercancel", (e) => release(e, true));
        card.addEventListener("contextmenu", (e) => e.preventDefault());

        card.addEventListener("click", (e) => {
            const action = e.target.closest("[data-action]");
            if (action?.dataset.action === "year") {
                e.preventDefault();
                loadYear(Number(action.dataset.year));
            } else if (action?.dataset.action === "replay") {
                e.preventDefault();
                paused = false;
                show(0);
                syncPlayback();
            }
        });

        prevBtn.addEventListener("click", () => {
            markInteracted();
            prev();
        });
        nextBtn.addEventListener("click", () => {
            markInteracted();
            next();
        });
        pauseBtn.addEventListener("click", () => {
            paused = !paused;
            syncPlayback();
        });

        document.addEventListener("keydown", (e) => {
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            const target = e.target instanceof Element ? e.target : document.body;
            if (target.closest("input, textarea, select")) return;
            if (e.key === "ArrowRight") {
                markInteracted();
                next();
            } else if (e.key === "ArrowLeft") {
                markInteracted();
                prev();
            } else if (e.key === " " && !target.closest("button, a")) {
                e.preventDefault();
                paused = !paused;
                syncPlayback();
            }
        });

        document.addEventListener("visibilitychange", () => {
            hidden = document.hidden;
            syncPlayback();
        });
    }

    /* ---------- boot ------------------------------------------------------ */

    function latestRecapYear(now = new Date()) {
        const year = now.getFullYear();
        const released =
            now >= new Date(year, RECAP_RELEASE.month, RECAP_RELEASE.day);
        return released ? year : year - 1;
    }

    // The latest recap plus the one before it.
    function recapYears() {
        const latest = latestRecapYear();
        return [latest, latest - 1].filter((y) => y >= FIRST_RECAP_YEAR);
    }

    function hasRecap(year) {
        return recapYears().includes(year);
    }

    // ?year=2025 links straight to an older recap (ignored if not offered).
    function initialYear() {
        const requested = Number(new URLSearchParams(location.search).get("year"));
        return hasRecap(requested) ? requested : recapYears()[0];
    }

    function renderYearSwitcher(current) {
        const years = recapYears();
        yearsEl.replaceChildren(
            ...(years.length < 2
                ? []
                : years.map((y) =>
                      h(
                          "button",
                          {
                              type: "button",
                              class: "recap-year",
                              "aria-pressed": String(y === current),
                              onclick: () => loadYear(y),
                          },
                          y,
                      ),
                  )),
        );
        yearsEl.hidden = years.length < 2;
    }

    function setLoading() {
        root.classList.remove("is-message");
        root.classList.add("is-loading");
        pauseBtn.hidden = true;
        statusEl.replaceChildren(
            h("div", { class: "recap-spinner", "aria-hidden": "true" }),
            h("p", {}, "Pouring your recap\u2026"),
        );
    }

    function showMessage(...content) {
        root.classList.remove("is-loading");
        root.classList.add("is-message");
        pauseBtn.hidden = true;
        statusEl.replaceChildren(h("p", {}, ...content));
    }

    function stopPlayer() {
        if (anim) anim.cancel();
        anim = null;
        index = -1;
        stories = [];
        slidesEl.textContent = "";
        progressEl.textContent = "";
        counterEl.textContent = "";
        prevBtn.disabled = nextBtn.disabled = true;
    }

    async function fetchJson(url) {
        const response = await fetch(url, { credentials: "include" });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data || data.error) throw new Error(`Failed: ${url}`);
        return data;
    }

    let user = null;
    let currentYear = null;
    let loadToken = 0;
    let inputBound = false;

    async function loadYear(year) {
        if (year === currentYear && !root.classList.contains("is-message")) return;
        const token = ++loadToken;
        currentYear = year;

        const url = new URL(location.href);
        if (year === recapYears()[0]) url.searchParams.delete("year");
        else url.searchParams.set("year", year);
        history.replaceState(null, "", url);

        document.title = `\u{1F37A} Boozer \u00B7 ${year} Recap`;
        $("recap-title").textContent = recapYears().length < 2 ? `${year} Recap` : "Recap";
        renderYearSwitcher(year);
        stopPlayer();
        setLoading();

        let recap, global;
        try {
            [recap, global] = await Promise.all([
                fetchJson(
                    `${API_BASE_URL}/users/${encodeURIComponent(user.username)}/recap?year=${year}`,
                ),
                fetchJson(`${API_BASE_URL}/recaps/${year}`),
            ]);
        } catch {
            if (token !== loadToken) return;
            return showMessage(`Your ${year} recap isn't available yet. Check back soon!`);
        }
        if (token !== loadToken) return;

        stories = buildStories(year, user, recap, global);
        renderStories();

        // Wait for the first card + fonts (briefly) so it doesn't pop in.
        mountBackground(stories[0]);
        await Promise.race([
            Promise.all([loadSvg(stories[0].card), document.fonts?.ready]),
            new Promise((r) => setTimeout(r, 1500)),
        ]);
        if (token !== loadToken) return;

        root.classList.remove("is-loading");
        pauseBtn.hidden = false;
        paused = false;
        if (!inputBound) {
            inputBound = true;
            bindInput();
            card.setAttribute("tabindex", "0");
        }
        show(0);
        syncPlayback();

        // Warm the rest of the cards in the background.
        const warm = () => stories.forEach((s) => loadSvg(s.card));
        (window.requestIdleCallback || setTimeout)(warm, 1000);
    }

    async function init() {
        // Start fetching the first card while we wait on the API.
        loadSvg("01");

        try {
            user = await getUser();
        } catch {
            user = null;
        }
        if (!user || typeof user !== "object") {
            const login = h("a", { href: "./login.html" }, "log in");
            if (user === 401) return showMessage("You need to ", login, " to view your recap.");
            return showMessage("Recap not available right now. Please try again later.");
        }

        loadYear(initialYear());
    }

    init();
})();
