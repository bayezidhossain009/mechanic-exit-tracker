/**
 * Photo capture + persistence. On Android the compressed JPEG bytes are
 * written to internal storage under {@link PHOTOS_DIR} and only the file URI
 * is stored in SQLite. On web the data URL is returned directly.
 */
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";

import { uid } from "@/utils/uid";
import { isNativePlatform } from "@/utils/platform";
import { PHOTOS_DIR, writeBase64File } from "./StorageService";

export interface CapturedPhoto {
  /** URI stored in SQLite (file:// on native, data: on web). */
  uri: string;
}

export const PhotoService = {
  /**
   * Prompts the user to take a photo or pick one from the gallery, then
   * persists it to app-internal storage on native platforms.
   */
  async capture(): Promise<CapturedPhoto | undefined> {
    const photo = await Camera.getPhoto({
      quality: 70,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Prompt,
      correctOrientation: true,
      width: 640,
      height: 640,
    });
    const dataUrl = photo.dataUrl;
    if (!dataUrl) return undefined;
    return this.saveDataUrl(dataUrl);
  },

  /**
   * Persists an existing data URL. Used by the file-input fallback and
   * anywhere else that already has base64 bytes.
   */
  async saveDataUrl(dataUrl: string): Promise<CapturedPhoto> {
    if (!isNativePlatform()) {
      return { uri: dataUrl };
    }
    const match = /^data:(.*?);base64,(.*)$/.exec(dataUrl);
    if (!match) throw new Error("Unsupported photo payload");
    const mimeType = match[1] || "image/jpeg";
    const base64 = match[2] ?? "";
    const ext = mimeToExtension(mimeType);
    const filename = `${uid()}.${ext}`;
    const written = await writeBase64File(PHOTOS_DIR, filename, base64, mimeType);
    return { uri: written.uri };
  },
};

function mimeToExtension(mime: string): string {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}