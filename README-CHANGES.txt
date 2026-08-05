RapidCare source update

Implemented from the supplied recording:
- Changed the main positioning to “Residential. Commercial. Industrial. Property Services.”
- Replaced mismatched external imagery with optimized local Pexels images.
- Broadened the service presentation beyond industrial-only work.
- Added a prominent trust strip and a professional service-standards/reference section without inventing customer reviews.
- Rebuilt the quote form with a modern responsive layout and inline AJAX status handling.
- Added ad.html as a direct-response paid-ad landing page. It is not linked in the main navigation and is marked noindex/nofollow.
- Added UTM capture fields to the ad form.
- Added a functional mobile menu, persistent mobile call CTA, accessibility states, reduced-motion support and mobile-specific layout rules.
- Added Cloudflare-ready support files: _headers, _redirects, 404.html, robots.txt, sitemap.xml and site.webmanifest.

Deployment:
Upload the contents of this ZIP directly to the Cloudflare Pages project root. No build command is required.

Ad destination example:
https://rapidcare.ca/ad.html?utm_source=meta&utm_medium=paid_social&utm_campaign=rapidcare
