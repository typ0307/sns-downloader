import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { Readable } from "node:stream";
import os from "node:os";
import path from "node:path";
import JSZip from "jszip";
import youtubedl from "youtube-dl-exec";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_COOKIE_BYTES = 1024 * 1024;
const ALLOWED_HOSTS = new Set([
  "instagram.com", "www.instagram.com",
  "x.com", "www.x.com", "mobile.x.com",
  "twitter.com", "www.twitter.com", "mobile.twitter.com",
]);
const PINTEREST_DOMAINS = new Set([
  "com", "fr", "de", "ch", "jp", "cl", "ca", "it", "co.uk", "nz", "ru", "com.au", "at", "pt", "co.kr", "es", "com.mx", "dk", "ph", "th", "com.uy", "co", "nl", "info", "kr", "ie", "vn", "com.vn", "ec", "mx", "in", "pe", "co.at", "hu", "co.in", "co.nz", "id", "com.ec", "com.py", "tw", "be", "uk", "com.bo", "com.pe",
]);

function supportedUrl(raw: unknown): raw is string {
  if (typeof raw !== "string" || raw.length > 2048) return false;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.toLowerCase();
    if (ALLOWED_HOSTS.has(host)) return true;
    const isPinterestHost = [...PINTEREST_DOMAINS].some((domain) => {
      const base = `pinterest.${domain}`;
      return host === base || host.endsWith(`.${base}`);
    });
    return isPinterestHost && url.pathname.startsWith("/pin/");
  } catch {
    return false;
  }
}

function validCookies(value: unknown): value is string {
  if (typeof value !== "string" || Buffer.byteLength(value, "utf8") > MAX_COOKIE_BYTES) return false;
  return value.split(/\r?\n/).every((line) => {
    const trimmed = line.trim();
    return !trimmed || trimmed.startsWith("#") || trimmed.split("\t").length === 7;
  });
}

function safeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 180) || "media";
}

export async function POST(request: Request) {
  let body: { url?: unknown; cookies?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }
  if (!supportedUrl(body.url)) return Response.json({ error: "UNSUPPORTED_URL" }, { status: 400 });
  if (body.cookies !== undefined && !validCookies(body.cookies)) {
    return Response.json({ error: "INVALID_COOKIE_FILE" }, { status: 400 });
  }

  const tempDir = await mkdtemp(path.join(os.tmpdir(), "sns-downloader-"));
  let streamingArchive = false;
  try {
    const output = path.join(tempDir, "%(title).100B-%(id)s.%(ext)s");
    const args: Record<string, string | boolean | number> = {
      output,
      format: "best",
      noWarnings: true,
      noProgress: true,
      quiet: true,
      ignoreErrors: true,
      restrictFilenames: true,
      socketTimeout: 20,
      retries: 2,
      maxFilesize: 100 * 1024 * 1024,
    };
    if (body.cookies) {
      const cookiePath = path.join(tempDir, "cookies.txt");
      await writeFile(cookiePath, body.cookies, { mode: 0o600 });
      args.cookies = cookiePath;
    }

    try {
      await youtubedl(body.url, args, { cwd: tempDir, timeout: 50_000 });
    } catch (error) {
      const detail = error instanceof Error ? error.message.toLowerCase() : "";
      if (/login|sign in|cookie|private|authentication|401|403/.test(detail)) {
        return Response.json({ error: "LOGIN_REQUIRED" }, { status: 401 });
      }
      if (/429|rate limit|too many/.test(detail)) {
        return Response.json({ error: "RATE_LIMITED" }, { status: 429 });
      }
      return Response.json({ error: "EXTRACT_FAILED" }, { status: 502 });
    }

    const names = (await readdir(tempDir)).filter((name) => name !== "cookies.txt" && !name.endsWith(".part") && !name.endsWith(".ytdl"));
    if (!names.length) return Response.json({ error: "MEDIA_NOT_FOUND" }, { status: 404 });

    if (names.length === 1) {
      const name = safeFilename(names[0]);
      const extension = path.extname(name).toLowerCase();
      const contentType = extension === ".mp4" || extension === ".m4v" || extension === ".mov"
        ? "video/mp4"
        : extension === ".webm"
          ? "video/webm"
          : extension === ".png"
            ? "image/png"
            : extension === ".webp"
              ? "image/webp"
              : extension === ".gif"
                ? "image/gif"
                : extension === ".jpg" || extension === ".jpeg"
                  ? "image/jpeg"
                  : "application/octet-stream";
      const mediaStream = createReadStream(path.join(tempDir, names[0]));
      streamingArchive = true;
      mediaStream.once("close", () => { void rm(tempDir, { recursive: true, force: true }); });
      mediaStream.once("end", () => { void rm(tempDir, { recursive: true, force: true }); });
      mediaStream.once("error", () => { void rm(tempDir, { recursive: true, force: true }); });
      return new Response(Readable.toWeb(mediaStream as unknown as Readable) as unknown as BodyInit, {
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${name}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const archive = new JSZip();
    const usedNames = new Set<string>();
    for (const name of names) {
      let archiveName = safeFilename(name);
      if (usedNames.has(archiveName)) archiveName = `${randomUUID().slice(0, 8)}-${archiveName}`;
      usedNames.add(archiveName);
      archive.file(archiveName, createReadStream(path.join(tempDir, name)));
    }
    const zipStream = archive.generateNodeStream({ streamFiles: true, compression: "STORE" });
    streamingArchive = true;
    zipStream.once("close", () => { void rm(tempDir, { recursive: true, force: true }); });
    zipStream.once("end", () => { void rm(tempDir, { recursive: true, force: true }); });
    zipStream.once("error", () => { void rm(tempDir, { recursive: true, force: true }); });
    return new Response(Readable.toWeb(zipStream as unknown as Readable) as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="sns-media-${Date.now()}.zip"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: "EXTRACT_FAILED" }, { status: 502 });
  } finally {
    if (!streamingArchive) await rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
  }
}
