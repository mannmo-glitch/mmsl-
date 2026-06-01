const http = require("http");
const fs = require("fs/promises");
const path = require("path");

const root = __dirname;
const contentPath = path.join(root, "data", "site-content.json");
const credentialsPath = path.join(root, "data", "cms-user.json");
const uploadRoot = path.join(root, "assets", "cms");
const port = Number(process.env.PORT || 3000);
const defaultCredentials = {
  username: process.env.CMS_USERNAME || "admin",
  password: process.env.CMS_PASSWORD || "admin123"
};

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".ico": "image/x-icon"
};

const uploadTypes = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "image/gif": ".gif",
  "image/heic": ".heic",
  "image/heif": ".heif"
};

function send(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 15_000_000) {
        req.destroy();
        reject(new Error("Request body too large"));
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function cleanBaseName(filename = "image") {
  return path
    .basename(filename, path.extname(filename))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "image";
}

async function getCmsCredentials() {
  try {
    const json = JSON.parse(await fs.readFile(credentialsPath, "utf8"));
    return {
      username: String(json.username || defaultCredentials.username),
      password: String(json.password || defaultCredentials.password)
    };
  } catch (error) {
    return defaultCredentials;
  }
}

async function saveCmsCredentials(credentials) {
  await fs.mkdir(path.dirname(credentialsPath), { recursive: true });
  await fs.writeFile(credentialsPath, `${JSON.stringify(credentials, null, 2)}\n`, "utf8");
}

async function isCmsPassword(req) {
  const credentials = await getCmsCredentials();
  return req.headers["x-cms-password"] === credentials.password;
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";

  const filePath = path.normalize(path.join(root, pathname));
  if (!filePath.startsWith(root)) {
    send(res, 403, "Forbidden");
    return;
  }

  try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    send(res, 200, data, mimeTypes[ext] || "application/octet-stream");
  } catch (error) {
    send(res, 404, "Not found");
  }
}

async function handleApi(req, res) {
  if (req.url.startsWith("/api/login") && req.method === "POST") {
    try {
      const body = await readBody(req);
      const payload = JSON.parse(body);
      const credentials = await getCmsCredentials();
      if (payload.username !== credentials.username || payload.password !== credentials.password) {
        send(res, 401, JSON.stringify({ error: "Invalid username or password" }), "application/json; charset=utf-8");
        return;
      }
      send(res, 200, JSON.stringify({ ok: true }), "application/json; charset=utf-8");
    } catch (error) {
      send(res, 400, JSON.stringify({ error: "Invalid login request" }), "application/json; charset=utf-8");
    }
    return;
  }

  if (req.url.startsWith("/api/credentials") && req.method === "POST") {
    try {
      const body = await readBody(req);
      const payload = JSON.parse(body);
      const credentials = await getCmsCredentials();
      const username = String(payload.username || "").trim();
      const password = String(payload.password || "");
      const confirmPassword = String(payload.confirmPassword || "");

      if (payload.currentUsername !== credentials.username || payload.currentPassword !== credentials.password) {
        send(res, 401, JSON.stringify({ error: "Current login is invalid" }), "application/json; charset=utf-8");
        return;
      }

      if (!username || !password || password !== confirmPassword) {
        send(res, 400, JSON.stringify({ error: "Username and matching passwords are required" }), "application/json; charset=utf-8");
        return;
      }

      await saveCmsCredentials({ username, password });
      send(res, 200, JSON.stringify({ ok: true, username }), "application/json; charset=utf-8");
    } catch (error) {
      send(res, 400, JSON.stringify({ error: "Cannot update login details" }), "application/json; charset=utf-8");
    }
    return;
  }

  if (req.url.startsWith("/api/content") && req.method === "GET") {
    try {
      const content = await fs.readFile(contentPath, "utf8");
      send(res, 200, content, "application/json; charset=utf-8");
    } catch (error) {
      send(res, 500, JSON.stringify({ error: "Cannot read CMS content" }), "application/json; charset=utf-8");
    }
    return;
  }

  if (req.url.startsWith("/api/content") && req.method === "POST") {
    if (!(await isCmsPassword(req))) {
      send(res, 401, JSON.stringify({ error: "Invalid CMS password" }), "application/json; charset=utf-8");
      return;
    }

    try {
      const body = await readBody(req);
      const json = JSON.parse(body);
      await fs.mkdir(path.dirname(contentPath), { recursive: true });
      await fs.writeFile(contentPath, `${JSON.stringify(json, null, 2)}\n`, "utf8");
      send(res, 200, JSON.stringify({ ok: true }), "application/json; charset=utf-8");
    } catch (error) {
      send(res, 400, JSON.stringify({ error: "Invalid JSON content" }), "application/json; charset=utf-8");
    }
    return;
  }

  if (req.url.startsWith("/api/upload") && req.method === "POST") {
    if (!(await isCmsPassword(req))) {
      send(res, 401, JSON.stringify({ error: "Invalid CMS password" }), "application/json; charset=utf-8");
      return;
    }

    try {
      const body = await readBody(req);
      const payload = JSON.parse(body);
      const mimeType = String(payload.mimeType || "");
      const extension = uploadTypes[mimeType];

      if (!extension || typeof payload.data !== "string") {
        send(res, 400, JSON.stringify({ error: "Only JPG, PNG, WebP, SVG, GIF or HEIC images are allowed" }), "application/json; charset=utf-8");
        return;
      }

      const base64 = payload.data.replace(/^data:[^;]+;base64,/, "");
      const buffer = Buffer.from(base64, "base64");
      if (!buffer.length || buffer.length > 10_000_000) {
        send(res, 400, JSON.stringify({ error: "Image must be smaller than 10MB" }), "application/json; charset=utf-8");
        return;
      }

      await fs.mkdir(uploadRoot, { recursive: true });
      const filename = `${Date.now()}-${cleanBaseName(payload.filename)}${extension}`;
      const filePath = path.join(uploadRoot, filename);
      await fs.writeFile(filePath, buffer);

      send(res, 200, JSON.stringify({ ok: true, path: `assets/cms/${filename}` }), "application/json; charset=utf-8");
    } catch (error) {
      send(res, 400, JSON.stringify({ error: "Image upload failed" }), "application/json; charset=utf-8");
    }
    return;
  }

  send(res, 404, JSON.stringify({ error: "Unknown API route" }), "application/json; charset=utf-8");
}

const server = http.createServer(async (req, res) => {
  if (req.url.startsWith("/api/")) {
    await handleApi(req, res);
    return;
  }

  await serveStatic(req, res);
});

server.listen(port, () => {
  console.log(`Website: http://localhost:${port}/`);
  console.log(`CMS:     http://localhost:${port}/admin.html`);
  console.log(`Default CMS username: ${defaultCredentials.username}`);
  console.log(`Default CMS password: ${defaultCredentials.password}`);
});
