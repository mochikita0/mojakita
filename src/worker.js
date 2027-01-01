import { OGP_JPEG_BASE64 } from "./ogp-image-01.js";
import {
  FAVICON_16_PNG_BASE64,
  FAVICON_32_PNG_BASE64,
  APPLE_TOUCH_ICON_PNG_BASE64,
} from "./favicon-image-01.js";

// Google Tag Manager (container ID: GTM-KRJRRK57) — installed site-wide via this Worker.
// GA4 is measured through GTM only; no direct GA tag (avoids double counting).
const GOOGLE_TAG = `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-KRJRRK57');</script>`;
const GOOGLE_TAG_NOSCRIPT = `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-KRJRRK57" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;

// Cloudflare Web Analytics
const CLOUDFLARE_WEB_ANALYTICS = `<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "0c9f0d30d24c4adbb5b9aa4e97aecc67"}'></script><!-- End Cloudflare Web Analytics -->`;

const SECURITY_HEADERS = {
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://tagmanager.google.com https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://www.googletagmanager.com https://tagmanager.google.com",
    "img-src 'self' data: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.google.com https://cloudflareinsights.com https://static.cloudflareinsights.com",
    "frame-src https://www.googletagmanager.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "upgrade-insecure-requests",
  ].join("; "),
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
};

function withSecurityHeaders(response) {
  const secured = new Response(response.body, response);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    secured.headers.set(name, value);
  }
  return secured;
}

let ogpJpegBytes = null;
function ogpImageResponse() {
  if (!ogpJpegBytes) {
    const binary = atob(OGP_JPEG_BASE64);
    ogpJpegBytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) ogpJpegBytes[i] = binary.charCodeAt(i);
  }
  return withSecurityHeaders(
    new Response(ogpJpegBytes, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400",
      },
    })
  );
}

const FAVICON_ROUTES = {
  "/assets/favicon-16-01.png": FAVICON_16_PNG_BASE64,
  "/assets/favicon-32-01.png": FAVICON_32_PNG_BASE64,
  "/assets/apple-touch-icon-01.png": APPLE_TOUCH_ICON_PNG_BASE64,
  "/favicon.ico": FAVICON_32_PNG_BASE64,
};
const faviconBytesCache = {};
function faviconResponse(pathname) {
  if (!faviconBytesCache[pathname]) {
    const binary = atob(FAVICON_ROUTES[pathname]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    faviconBytesCache[pathname] = bytes;
  }
  return withSecurityHeaders(
    new Response(faviconBytesCache[pathname], {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=86400",
      },
    })
  );
}

export default {
  async fetch(request, env) {
    const pathname = new URL(request.url).pathname;
    if (pathname === "/assets/ogp-mojakita-01.jpg") {
      return ogpImageResponse();
    }
    if (FAVICON_ROUTES[pathname]) {
      return faviconResponse(pathname);
    }
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      return withSecurityHeaders(response);
    }
    const transformed = new HTMLRewriter()
      .on("head", {
        element(element) {
          element.append(GOOGLE_TAG, { html: true });
        },
      })
      .on("body", {
        element(element) {
          element.prepend(GOOGLE_TAG_NOSCRIPT, { html: true });
          element.append(CLOUDFLARE_WEB_ANALYTICS, { html: true });
        },
      })
      .transform(response);
    return withSecurityHeaders(transformed);
  },
};
