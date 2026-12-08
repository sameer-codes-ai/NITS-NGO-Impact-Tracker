import { BadRequestException, Injectable, NotFoundException, ServiceUnavailableException, StreamableFile } from '@nestjs/common';
import { createHash } from 'node:crypto';

export const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;
const permittedObject = /^expenses\/[0-9a-f]{64}\.(pdf|jpg|png)$/;

export interface EvidenceFile {
  buffer: Buffer;
  size: number;
}

const fileTypes = [
  { extension: 'pdf', type: 'application/pdf', signature: Buffer.from('%PDF-') },
  { extension: 'jpg', type: 'image/jpeg', signature: Buffer.from([0xff, 0xd8, 0xff]) },
  { extension: 'png', type: 'image/png', signature: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
];

@Injectable()
export class EvidenceStorageService {
  private configuration() {
    const project = process.env.SUPABASE_EVIDENCE_URL;
    const key = process.env.SUPABASE_EVIDENCE_SERVICE_ROLE_KEY;
    const bucket = process.env.SUPABASE_EVIDENCE_BUCKET;
    const url = project ? URL.parse(project) : null;
    if (!url || url.protocol !== 'https:' || !key || !bucket || !/^[a-z0-9_-]{1,63}$/.test(bucket)) return null;
    if (url.href !== `${url.origin}/`) return null;
    return { base: `${url.origin}/storage/v1`, key, bucket };
  }

  async uploadsAvailable() {
    try {
      await this.verifyConfiguration();
      return true;
    } catch {
      return false;
    }
  }

  async verifyConfiguration() {
    const config = this.configuration();
    if (!config) throw new ServiceUnavailableException('Evidence storage is unavailable');
    const response = await this.request(`bucket/${config.bucket}`, 'GET', config);
    try {
      if (!response.ok) throw new Error();
      const bucket = await response.json();
      const allowed: unknown = bucket.allowed_mime_types;
      const mimeTypes = fileTypes.map(({ type }) => type);
      if (bucket.public !== false || !Number.isInteger(bucket.file_size_limit) ||
        bucket.file_size_limit < 1 || bucket.file_size_limit > MAX_EVIDENCE_BYTES ||
        !Array.isArray(allowed) || allowed.length !== mimeTypes.length || !mimeTypes.every((type) => allowed.includes(type))) {
        throw new Error();
      }
      return config;
    } catch {
      throw new ServiceUnavailableException('Evidence storage must use a private bucket with a 5 MB limit and PDF, JPEG, and PNG enabled');
    }
  }

  async upload(expenseId: string, file: EvidenceFile) {
    if (!file?.buffer?.length || file.buffer.length > MAX_EVIDENCE_BYTES) {
      throw new BadRequestException('Select a file no larger than 5 MB');
    }
    const fileType = fileTypes.find((kind) => file.buffer.subarray(0, kind.signature.length).equals(kind.signature));
    if (!fileType) throw new BadRequestException('Upload a PDF, JPEG, or PNG file');

    const digest = createHash('sha256').update(expenseId).update(':').update(file.buffer).digest('hex');
    const object = `expenses/${digest}.${fileType.extension}`;
    // The object name binds a retry to the same expense and identical bytes.
    const config = await this.verifyConfiguration();
    const result = await this.request(`object/${config.bucket}/${object}`, 'POST', config, file.buffer, fileType.type);
    await result.body?.cancel();
    if (!result.ok) throw new ServiceUnavailableException('Evidence storage is unavailable');
    return { url: `storage:${object}`, fileType: fileType.extension === 'pdf' ? 'DOCUMENT' as const : 'IMAGE' as const };
  }

  async download(reference: string) {
    const object = reference.startsWith('storage:') ? reference.slice('storage:'.length) : '';
    if (!permittedObject.test(object)) throw new NotFoundException('Evidence file not found');
    const config = await this.verifyConfiguration();
    const result = await this.request(`object/authenticated/${config.bucket}/${object}`, 'GET', config);
    if (result.status === 404) throw new NotFoundException('Evidence file not found');
    if (!result.ok || !result.body) throw new ServiceUnavailableException('Evidence storage is unavailable');
    const extension = object.split('.').pop();
    const reader = result.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        size += chunk.value.byteLength;
        if (size > MAX_EVIDENCE_BYTES) {
          await reader.cancel();
          throw new Error();
        }
        chunks.push(chunk.value);
      }
    } catch {
      throw new ServiceUnavailableException('Evidence file cannot be downloaded');
    } finally {
      reader.releaseLock();
    }
    return new StreamableFile(Buffer.concat(chunks, size), {
      type: 'application/octet-stream',
      disposition: `attachment; filename="evidence.${extension}"`,
    });
  }

  private async request(path: string, method: 'POST' | 'GET', config: { base: string; key: string }, buffer?: Buffer, contentType?: string) {
    try {
      return await fetch(`${config.base}/${path}`, {
        method,
        headers: {
          apikey: config.key, Authorization: `Bearer ${config.key}`,
          ...(contentType ? { 'Content-Type': contentType, 'x-upsert': 'true', 'Cache-Control': 'no-store' } : {}),
        },
        body: buffer ? new Uint8Array(buffer) : undefined,
        signal: AbortSignal.timeout(10000),
        redirect: 'error',
      });
    } catch {
      throw new ServiceUnavailableException('Evidence storage is unavailable');
    }
  }
}
