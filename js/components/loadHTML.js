
const stylesheetLoads = new Map();

function loadStylesheet(href) {
    const existing = Array.from(
        document.querySelectorAll('link[rel="stylesheet"]')
    ).find(link => link.href === href);

    if (existing) {
        return Promise.resolve();
    }

    if (stylesheetLoads.has(href)) {
        return stylesheetLoads.get(href);
    }

    const promise = new Promise(resolve => {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;

        link.onload = resolve;
        link.onerror = () => {
            console.error(`Stylesheet failed to load: ${href}`);
            resolve();
        };

        document.head.appendChild(link);
    });

    stylesheetLoads.set(href, promise);
    return promise;
}

export async function loadHTML(containerId, filePath) {
    const container = document.getElementById(containerId);

    if (!container) {
        throw new Error(`Container not found: ${containerId}`);
    }

    try {
        const response = await fetch(filePath);

        if (!response.ok) {
            throw new Error(
                `Could not load ${filePath}: ${response.status}`
            );
        }

        const html = await response.text();

        const parser = new DOMParser();
        const componentDocument = parser.parseFromString(
            html,
            "text/html"
        );

        const componentUrl = new URL(filePath, document.baseURI);

        const stylesheets = Array.from(
            componentDocument.querySelectorAll(
                'link[rel="stylesheet"]'
            )
        );

        await Promise.all(
            stylesheets.map(stylesheet => {
                const href = new URL(
                    stylesheet.getAttribute("href"),
                    componentUrl
                ).href;

                return loadStylesheet(href);
            })
        );

        const images = componentDocument.querySelectorAll("img");

        images.forEach(image => {
            const src = image.getAttribute("src");

            if (src) {
                image.src = new URL(src, componentUrl).href;
            }
        });

        container.innerHTML = componentDocument.body.innerHTML;

        console.log(`Component loaded: ${filePath}`);

    } catch (error) {
        console.error(error);
        container.innerHTML =
            "<p>Unable to load this component.</p>";
    }
}
