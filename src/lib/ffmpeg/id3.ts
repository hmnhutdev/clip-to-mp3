import { ID3Writer } from "browser-id3-writer";

export interface Id3TagsInput {
  title?: string;
  artist?: string;
  album?: string;
  coverFile?: File | Blob | null;
}

/** ID3v2.3 APIC picture type 0x03 = Cover (front) */
const APIC_TYPE_COVER_FRONT = 3;

/**
 * Embeds ID3v2.3 metadata (TIT2, TPE1, TALB, and optional APIC cover art)
 * into a raw MP3 Uint8Array and returns a Blob with MIME type `audio/mpeg`.
 */
export async function applyId3Tags(
  mp3Data: Uint8Array,
  tags: Id3TagsInput
): Promise<Blob> {
  // Copy exact byte range into a standalone ArrayBuffer (safe even if backed by SharedArrayBuffer)
  const ownedBytes = new Uint8Array(mp3Data.byteLength);
  ownedBytes.set(mp3Data);
  const mp3Buffer: ArrayBuffer = ownedBytes.buffer;

  const title = tags.title?.trim() ?? "";
  const artist = tags.artist?.trim() ?? "";
  const album = tags.album?.trim() ?? "";
  const hasCover = Boolean(tags.coverFile && tags.coverFile.size > 0);

  if (!title && !artist && !album && !hasCover) {
    return new Blob([mp3Buffer], { type: "audio/mpeg" });
  }

  const writer = new ID3Writer(mp3Buffer);

  if (title) {
    writer.setFrame("TIT2", title);
  }

  if (artist) {
    writer.setFrame("TPE1", [artist]);
  }

  if (album) {
    writer.setFrame("TALB", album);
  }

  if (tags.coverFile && tags.coverFile.size > 0) {
    const coverArrayBuffer = await tags.coverFile.arrayBuffer();
    if (coverArrayBuffer.byteLength > 0) {
      writer.setFrame("APIC", {
        type: APIC_TYPE_COVER_FRONT,
        data: coverArrayBuffer,
        description: "Cover",
      });
    }
  }

  writer.addTag();

  return writer.getBlob();
}
