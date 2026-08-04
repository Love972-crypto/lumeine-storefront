const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="13" fill="#21171d"/>
  <path d="M19 14v36h28" fill="none" stroke="#f7f2e9" stroke-width="5" stroke-linecap="square"/>
  <path d="M13 47 52 13" fill="none" stroke="#b9975b" stroke-width="1.5" stroke-linecap="round"/>
  <circle cx="52" cy="13" r="2.4" fill="#f7f2e9"/>
</svg>`;

export function GET() {
  return new Response(favicon, {
    headers: {
      "cache-control": "private, max-age=86400",
      "content-type": "image/svg+xml; charset=utf-8",
      "x-lumeine-build-id": process.env.LUMEINE_EMBEDDED_BUILD_ID ?? "working-tree",
      "x-lumeine-release-commit": process.env.LUMEINE_EMBEDDED_RELEASE_COMMIT ?? "working-tree",
    },
  });
}
