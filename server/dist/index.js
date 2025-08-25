"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const undici_1 = require("undici");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
const OPENVERSE_ENDPOINT = 'https://api.openverse.engineering/v1/images';
const WIKIMEDIA_ENDPOINT = 'https://commons.wikimedia.org/w/api.php';
function mapOpenverseResult(item) {
    const thumbCandidate = item.thumbnail || item.thumbnail_url || item.url;
    // Some Openverse deployments expose a JSON thumb endpoint like 
    // https://api.openverse.org/v1/images/<id>/thumb/?format=json which is not an image.
    // Prefer a direct image URL; fallback to the original url if unsure.
    const safeThumbnail = typeof thumbCandidate === 'string' && !/\/thumb\/?\?format=json$/i.test(thumbCandidate)
        ? thumbCandidate
        : item.url;
    return {
        id: item.id,
        url: item.url,
        thumbnail: safeThumbnail,
        title: item.title || 'Untitled',
        author: item.creator || null,
        width: item.width,
        height: item.height,
    };
}
async function fetchFromOpenverse(q, page, pageSize, license) {
    const url = new URL(OPENVERSE_ENDPOINT);
    url.searchParams.set('q', q);
    url.searchParams.set('license', license);
    url.searchParams.set('page', String(page));
    url.searchParams.set('page_size', String(pageSize));
    url.searchParams.set('format', 'json');
    url.searchParams.set('mature', 'false');
    const r = await (0, undici_1.fetch)(url.toString());
    if (!r.ok) {
        const text = await r.text();
        throw new Error(`Openverse error ${r.status}: ${text?.slice(0, 300)}`);
    }
    const data = await r.json();
    const images = (data.results || []).map(mapOpenverseResult);
    return { images, resultCount: data.result_count ?? images.length };
}
function mapWikimediaPageToImage(page) {
    const info = Array.isArray(page?.imageinfo) ? page.imageinfo[0] : undefined;
    const url = info?.url;
    const mime = info?.mime;
    // Only accept raster images
    if (!url || !mime || !/^image\/(jpeg|jpg|png|gif|webp|bmp|tiff|svg\+xml)$/i.test(mime))
        return null;
    return {
        id: String(page?.pageid || page?.title || url),
        // Serve the thumbnail URL as the main URL to guarantee an image response
        url: info?.thumburl || url,
        thumbnail: info?.thumburl || url,
        title: page?.title || 'Untitled',
        author: info?.user || null,
        width: info?.width,
        height: info?.height,
    };
}
async function fetchFromWikimedia(q, page, pageSize) {
    const offset = Math.max(0, (page - 1) * pageSize);
    const url = new URL(WIKIMEDIA_ENDPOINT);
    url.searchParams.set('action', 'query');
    url.searchParams.set('format', 'json');
    url.searchParams.set('generator', 'search');
    url.searchParams.set('gsrsearch', q);
    url.searchParams.set('gsrnamespace', '6'); // File namespace
    url.searchParams.set('gsrlimit', String(pageSize));
    url.searchParams.set('gsroffset', String(offset));
    url.searchParams.set('prop', 'imageinfo');
    url.searchParams.set('iiprop', 'url|size|user|mime');
    url.searchParams.set('iiurlwidth', '400');
    const r = await (0, undici_1.fetch)(url.toString());
    if (!r.ok) {
        const text = await r.text();
        throw new Error(`Wikimedia error ${r.status}: ${text?.slice(0, 300)}`);
    }
    const data = await r.json();
    const pages = data?.query?.pages || {};
    const images = Object.values(pages)
        .map((p) => mapWikimediaPageToImage(p))
        .filter((x) => !!x);
    return { images, resultCount: images.length };
}
app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
});
// Search images via providers with fallback (Openverse → Wikimedia)
app.get('/api/images', async (req, res) => {
    try {
        const q = String(req.query.q || 'still life');
        const page = Number(req.query.page || 1);
        const pageSize = Math.min(Number(req.query.pageSize || 30), 50);
        const license = String(req.query.license || 'cc0,by');
        const providerPref = String(req.query.provider || process.env.IMAGE_PROVIDER || 'auto');
        const providers = providerPref === 'openverse' ? ['openverse', 'wikimedia'] :
            providerPref === 'wikimedia' ? ['wikimedia'] :
                ['openverse', 'wikimedia'];
        let lastError = null;
        for (const provider of providers) {
            try {
                if (provider === 'openverse') {
                    const { images, resultCount } = await fetchFromOpenverse(q, page, pageSize, license);
                    return res.json({ images, resultCount, provider: 'openverse' });
                }
                if (provider === 'wikimedia') {
                    const { images, resultCount } = await fetchFromWikimedia(q, page, pageSize);
                    return res.json({ images, resultCount, provider: 'wikimedia' });
                }
            }
            catch (e) {
                lastError = e;
                console.warn(`[images] provider ${provider} failed:`, e?.message || e);
                continue;
            }
        }
        return res.status(502).json({ error: 'All providers failed', details: lastError?.message || String(lastError) });
    }
    catch (err) {
        res.status(500).json({ error: 'Failed to fetch images', details: err?.message });
    }
});
// Provide curated and dynamic suggestions
app.get('/api/suggestions', (req, res) => {
    const mode = String(req.query.mode || 'mixed');
    const base = [
        'one ceramic mug on plain background',
        'pair of sneakers on table',
        'fruit still life bowl apple banana orange',
        'office desk pens notebook phone glasses',
        'messy bookshelf with books and trinkets',
        'kitchen counter with utensils and jars',
        'portrait headshot face neutral lighting',
        'street market with people and stalls',
        'city intersection cars and pedestrians',
        'landscape park with benches and trees',
    ];
    const faces = [
        'portrait headshot male neutral background',
        'portrait headshot female neutral background',
        'profile portrait side view',
        'older face wrinkles close-up',
        'child face portrait natural light',
    ];
    const stillLife = [
        'fruit still life on dark background',
        'ceramic mug with spoon',
        'glasses phone notebook flat lay',
        'watch and keys on wooden table',
    ];
    const scenes = [
        'kitchen counter cluttered utensils',
        'messy desk with cables and gadgets',
        'living room interior with couch and plants',
        'bookstore aisle with shelves of books',
    ];
    let out = base;
    if (mode === 'faces')
        out = faces;
    if (mode === 'still')
        out = stillLife;
    if (mode === 'scenes')
        out = scenes;
    res.json({ suggestions: out });
});
const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const primaryDist = path_1.default.resolve(__dirname, '../../client/dist');
const secondaryDist = path_1.default.resolve(__dirname, '../client-dist');
const clientDist = fs_1.default.existsSync(primaryDist) ? primaryDist : (fs_1.default.existsSync(secondaryDist) ? secondaryDist : null);
if (process.env.NODE_ENV === 'production') {
    if (clientDist) {
        // Explicit root and index routes
        app.get('/', (_req, res) => {
            res.sendFile(path_1.default.join(clientDist, 'index.html'));
        });
        app.get('/index.html', (_req, res) => {
            res.sendFile(path_1.default.join(clientDist, 'index.html'));
        });
        app.use(express_1.default.static(clientDist));
        // Fallback to index.html for non-API routes (Express 5 path-to-regexp safe)
        app.get(/^\/(?!api).*/, (_req, res) => {
            res.sendFile(path_1.default.join(clientDist, 'index.html'));
        });
    }
    else {
        console.warn('WARNING: No client dist directory found. Run "npm run build" first.');
    }
}
app.listen(PORT, () => {
    console.log(`server listening on http://localhost:${PORT}`);
});
//# sourceMappingURL=index.js.map