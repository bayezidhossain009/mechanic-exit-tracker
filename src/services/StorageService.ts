/**
 * File-system helpers wrapping Capacitor Filesystem. On Android these write
 * to app-internal storage under
 *
 *   {Data}/Mechanic Exit Tracker/{Photos|Reports|Backup}
 *
 * On web they degrade to blob downloads so exports still work in preview.
 */
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Capacitor } from "@capacitor/core";

import { isNativePlatform } from "@/utils/platform";

export const APP_ROOT_DIR = "Mechanic Exit Tracker";
export const PHOTOS_DIR = `${APP_ROOT_DIR}/Photos`;
export const REPORTS_DIR = `${APP_ROOT_DIR}/Reports`;
export const BACKUP_DIR = `${APP_ROOT_DIR}/Backup`;

const STORAGE_DIRECTORY = Directory.Data;

export interface WrittenFile {
  /** Absolute file:// URI on native; blob: URL on web. */
  uri: string;
  /** Relative path inside the app root (native only, empty on web). */
  relativePath: string;
}

/** Ensures every directory in the storage layout exists. Safe to call repeatedly. */
export async function ensureAppDirectories(): Promise<void> {
  if (!isNativePlatform()) return;
  for (const path of [APP_ROOT_DIR, PHOTOS_DIR, REPORTS_DIR, BACKUP_DIR]) {
    await ensureDir(path);
  }
}

async function ensureDir(path: string): Promise<void> {
  try {
    await Filesystem.mkdir({ path, directory: STORAGE_DIRECTORY, recursive: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (!message.toLowerCase().includes("exist")) throw err;
  }
}

/** Writes a file (base64 payload) into internal storage on native or downloads it on web. */
export async function writeBase64File(
  directory: typeof PHOTOS_DIR | typeof REPORTS_DIR | typeof BACKUP_DIR,
  filename: string,
  base64Data: string,
  mimeType: string,
): Promise<WrittenFile> {
  if (isNativePlatform()) {
    await ensureAppDirectories();
    const relativePath = `${directory}/${filename}`;
    const result = await Filesystem.writeFile({
      path: relativePath,
      data: base64Data,
      directory: STORAGE_DIRECTORY,
      recursive: true,
    });
    return { uri: result.uri, relativePath };
  }
  const blob = base64ToBlob(base64Data, mimeType);
  const url = URL.createObjectURL(blob);
  triggerBrowserDownload(url, filename);
  return { uri: url, relativePath: "" };
}

/** Writes a text file (utf-8) into internal storage on native or downloads it on web. */
export async function writeTextFile(
  directory: typeof PHOTOS_DIR | typeof REPORTS_DIR | typeof BACKUP_DIR,
  filename: string,
  contents: string,
  mimeType: string,
): Promise<WrittenFile> {
  if (isNativePlatform()) {
    await ensureAppDirectories();
    const relativePath = `${directory}/${filename}`;
    const result = await Filesystem.writeFile({
      path: relativePath,
      data: contents,
      directory: STORAGE_DIRECTORY,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    return { uri: result.uri, relativePath };
  }
  const blob = new Blob([contents], { type: mimeType });
  const url = URL.createObjectURL(blob);
  triggerBrowserDownload(url, filename);
  return { uri: url, relativePath: "" };
}

/** Reads a text file previously written to internal storage. */
export async function readTextFile(relativePath: string): Promise<string> {
  const result = await Filesystem.readFile({
    path: relativePath,
    directory: STORAGE_DIRECTORY,
    encoding: Encoding.UTF8,
  });
  return typeof result.data === "string" ? result.data : "";
}

/** Converts a stored file:// URI into a URL the WebView can render. */
export function toDisplayUri(uri: string | undefined): string | undefined {
  if (!uri) return undefined;
  if (uri.startsWith("data:") || uri.startsWith("blob:") || uri.startsWith("http")) return uri;
  return Capacitor.convertFileSrc(uri);
}

function triggerBrowserDownload(url: string, filename: string): void {
  if (typeof document === "undefined") return;
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}