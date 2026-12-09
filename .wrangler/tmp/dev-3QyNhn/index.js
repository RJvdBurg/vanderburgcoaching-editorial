var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker/redirects.js
var REDIRECTS = {
  // pagina's (page-sitemap.xml)
  "/v-crirkle-coaching": "/v-cirkel-coaching.html",
  "/individuele-coaching-voor-proffesionals": "/individuele-coaching.html",
  "/coaching-noordwijk": "/coaching.html",
  "/burn-out-en-stress-coaching": "/burn-out-stress-coaching.html",
  "/over-deborah": "/over-deborah.html",
  "/eft-therapie": "/eft-relatietherapie.html",
  "/relatietherapie-katwijk": "/relatietherapie-katwijk.html",
  "/tarieven": "/tarieven.html",
  "/cookiebeleid-eu": "/cookiebeleid.html",
  "/privacy-beleid": "/privacy-beleid.html",
  "/contact": "/contact.html",
  "/relatiecoaching": "/relaties.html",
  "/coaching-en-relatietherapie": "/aanbod.html",
  // bericht (post-sitemap.xml): V-Cirkel + EFT -> methode
  "/expertises": "/methode.html",
  // werden intern gelinkt maar gaven 404 of een eigen WP-redirect
  "/eft-relatietherapie": "/eft-relatietherapie.html",
  "/relatietherapie": "/relatietherapie.html",
  "/kennismaking": "/kennismaking.html",
  "/diensten": "/aanbod.html",
  // archieven
  "/category/uncategorized": "/artikelen.html",
  "/tag/coaching": "/coaching.html",
  "/tag/expertise": "/methode.html",
  "/tag/noordwijk": "/werkgebied.html",
  "/author/admin": "/over-deborah.html",
  // Yoast-sitemaps
  "/sitemap_index.xml": "/sitemap.xml",
  "/page-sitemap.xml": "/sitemap.xml",
  "/post-sitemap.xml": "/sitemap.xml",
  "/category-sitemap.xml": "/sitemap.xml",
  "/post_tag-sitemap.xml": "/sitemap.xml",
  "/author-sitemap.xml": "/sitemap.xml",
  "/wp-sitemap.xml": "/sitemap.xml"
};
var GONE_PREFIXES = [
  "/wp-content/",
  "/wp-includes/",
  "/wp-json",
  "/wp-admin",
  "/wp-login.php",
  "/xmlrpc.php",
  "/feed",
  "/comments/feed",
  "/wp-cron.php",
  "/wp-sitemap"
];

// worker/index.js
var PROD = "vanderburgcoaching.com";
var PROD_HOSTS = /* @__PURE__ */ new Set([PROD, "www." + PROD]);
var ROBOTS_LIVE = "User-agent: *\nAllow: /\n\nSitemap: https://" + PROD + "/sitemap.xml\n";
var ROBOTS_TEST = "User-agent: *\nDisallow: /\n";
var SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
};
function redirect(url, status = 301) {
  return new Response(null, { status, headers: { Location: url.toString(), "Cache-Control": "public, max-age=3600" } });
}
__name(redirect, "redirect");
function withHeaders(res, isProd) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(SECURITY)) if (!r.headers.has(k)) r.headers.set(k, v);
  if (isProd) r.headers.set("Strict-Transport-Security", "max-age=31536000");
  else r.headers.set("X-Robots-Tag", "noindex, nofollow");
  return r;
}
__name(withHeaders, "withHeaders");
async function asset(env, req, url, path) {
  const u = new URL(url);
  u.pathname = path;
  u.search = "";
  return env.ASSETS.fetch(new Request(u.toString(), { method: req.method === "HEAD" ? "HEAD" : "GET", headers: req.headers }));
}
__name(asset, "asset");
async function notFound(env, req, url) {
  const res = await asset(env, req, url, "/404.html");
  let body = res.ok ? await res.text() : "Pagina niet gevonden";
  body = body.replace(/<head>/i, '<head>\n<base href="/">');
  return new Response(body, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
}
__name(notFound, "notFound");
async function handle(req, env) {
  const url = new URL(req.url);
  const isProd = PROD_HOSTS.has(url.hostname);
  if (isProd && (env.SITE_MODE || "wordpress") !== "live") return fetch(req);
  let hostFix = false;
  if (isProd && (url.hostname !== PROD || url.protocol === "http:")) {
    url.hostname = PROD;
    url.protocol = "https:";
    url.port = "";
    hostFix = true;
  }
  const path = url.pathname;
  if (path === "/robots.txt") {
    return new Response(isProd ? ROBOTS_LIVE : ROBOTS_TEST, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const key = (path.length > 1 ? path.replace(/\/+$/, "") : path).toLowerCase();
  if (REDIRECTS[key]) {
    const to = new URL(REDIRECTS[key], url);
    to.search = url.search;
    return redirect(to);
  }
  if (GONE_PREFIXES.some((p) => key === p || key.startsWith(p.endsWith("/") ? p : p + "/") || key === p.replace(/\/$/, "")))
    return withHeaders(new Response("Deze pagina bestaat niet meer.", { status: 410, headers: { "Content-Type": "text/plain; charset=utf-8" } }), isProd);
  if (path === "/" && (url.searchParams.has("s") || url.searchParams.has("p") || url.searchParams.has("page_id"))) {
    for (const k of ["s", "p", "page_id"]) url.searchParams.delete(k);
    return redirect(url);
  }
  if (hostFix) return redirect(url);
  let res;
  if (path.endsWith("/")) {
    res = await asset(env, req, url, path + "index.html");
    if (res.status === 404 && path !== "/") {
      const html = await asset(env, req, url, path.replace(/\/+$/, "") + ".html");
      if (html.ok) {
        const to = new URL(path.replace(/\/+$/, "") + ".html", url);
        to.search = url.search;
        return redirect(to);
      }
    }
  } else {
    res = await env.ASSETS.fetch(req);
    if (res.status === 404 && !/\.[a-z0-9]+$/i.test(path)) {
      const html = await asset(env, req, url, path + ".html");
      if (html.ok) {
        const to = new URL(path + ".html", url);
        to.search = url.search;
        return redirect(to);
      }
    }
  }
  if (res.status === 404) res = await notFound(env, req, url);
  return withHeaders(res, isProd);
}
__name(handle, "handle");
var worker_default = { fetch: handle };

// ../../../../../../../Users/ronvanderburg/claude/vanderburgcoaching/praktijk-app/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../../../../Users/ronvanderburg/claude/vanderburgcoaching/praktijk-app/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-SZqqzN/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// ../../../../../../../Users/ronvanderburg/claude/vanderburgcoaching/praktijk-app/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-SZqqzN/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default,
  handle
};
//# sourceMappingURL=index.js.map
