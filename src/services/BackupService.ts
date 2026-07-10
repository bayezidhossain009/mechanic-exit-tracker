/**
 * JSON backup export/restore. On Android the file lands in
 * {Data}/Mechanic Exit Tracker/Backup/, on web it triggers a browser
 * download.
 */
import { backupRepository } from "@/repositories";
import type { BackupPayload } from "@/models";
import { BACKUP_DIR, writeTextFile, type WrittenFile } from "./StorageService";

function timestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

export const BackupService = {
  async export(): Promise<WrittenFile> {
    const payload = await backupRepository.export();
    const filename = `mechanic-exit-tracker-backup-${timestamp()}.json`;
    const json = JSON.stringify(payload, null, 2);
    return writeTextFile(BACKUP_DIR, filename, json, "application/json");
  },

  async restoreFromText(text: string): Promise<void> {
    const payload = JSON.parse(text) as BackupPayload;
    await backupRepository.restore(payload);
  },
};