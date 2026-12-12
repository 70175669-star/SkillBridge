import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { del, get, put } from "@vercel/blob";

function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

/**
 * Stores an uploaded CV privately.
 * Uses Vercel Blob (access: "private") when BLOB_READ_WRITE_TOKEN is configured,
 * and falls back to local storage/cvs/ in non-Vercel local development.
 */
export async function storeCvFile(params: {
  userId: string;
  kind: "pdf" | "docx";
  mimeType: string;
  buffer: Buffer;
}): Promise<string> {
  const fileName = `${params.userId}-${crypto.randomUUID()}.${params.kind}`;

  if (isBlobConfigured()) {
    const blob = await put(`cvs/${fileName}`, params.buffer, {
      access: "private",
      contentType: params.mimeType,
      addRandomSuffix: false,
    });
    return blob.url;
  }

  if (process.env.VERCEL === "1") {
    throw new Error(
      "BLOB_READ_WRITE_TOKEN is not configured. Add a Vercel Blob store before uploading CVs in production."
    );
  }

  const storageDir = path.resolve(process.cwd(), "storage", "cvs");
  fs.mkdirSync(storageDir, { recursive: true });
  const relativePath = path.join("storage", "cvs", fileName);
  fs.writeFileSync(path.resolve(process.cwd(), relativePath), params.buffer);
  return relativePath;
}

/**
 * Retrieves a stored CV for its authenticated owner from Vercel Blob or local disk.
 */
export async function retrieveCvFile(storagePath: string): Promise<{
  stream?: ReadableStream<Uint8Array>;
  buffer?: Buffer;
  contentType?: string;
} | null> {
  if (storagePath.startsWith("https://")) {
    if (!isBlobConfigured()) return null;
    const result = await get(storagePath, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }
    return {
      stream: result.stream,
      contentType: result.blob.contentType,
    };
  }

  const absPath = path.resolve(process.cwd(), storagePath);
  const allowedRoot = path.resolve(process.cwd(), "storage");
  if (!absPath.startsWith(allowedRoot) || !fs.existsSync(absPath)) {
    return null;
  }
  return { buffer: fs.readFileSync(absPath) };
}

/**
 * Deletes a stored CV from Vercel Blob or local disk.
 */
export async function removeCvFile(storagePath: string): Promise<void> {
  if (!storagePath) return;

  if (storagePath.startsWith("https://")) {
    if (isBlobConfigured()) {
      await del(storagePath).catch(() => {});
    }
    return;
  }

  const absPath = path.resolve(process.cwd(), storagePath);
  const allowedRoot = path.resolve(process.cwd(), "storage");
  if (absPath.startsWith(allowedRoot) && fs.existsSync(absPath)) {
    fs.unlinkSync(absPath);
  }
}
