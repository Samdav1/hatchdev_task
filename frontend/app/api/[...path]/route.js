export const dynamic = "force-dynamic";

function backendBaseUrl() {
  return (process.env.BACKEND_URL || "http://localhost:4000")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/i, "");
}

async function proxy(request, { params }) {
  const { path = [] } = await params;
  const search = new URL(request.url).search;
  const target = `${backendBaseUrl()}/api/${path.map(encodeURIComponent).join("/")}${search}`;

  const headers = new Headers();
  for (const name of ["content-type", "accept", "cookie"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const init = {
    method: request.method,
    headers,
    cache: "no-store",
    redirect: "manual",
  };
  if (!["GET", "HEAD"].includes(request.method)) {
    init.body = await request.text();
  }

  try {
    const upstream = await fetch(target, init);
    const responseHeaders = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) responseHeaders.set("content-type", contentType);
    for (const cookie of upstream.headers.getSetCookie?.() ?? []) {
      responseHeaders.append("set-cookie", cookie);
    }

    if ([204, 205, 304].includes(upstream.status)) {
      return new Response(null, { status: upstream.status, headers: responseHeaders });
    }
    return new Response(await upstream.arrayBuffer(), {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return Response.json({ error: "Backend unreachable" }, { status: 502 });
  }
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
