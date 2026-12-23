import {
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';

export interface UploadedDiskFile {
  filename: string;
  originalname: string;
  mimetype: string;
  size: number;
}

@Injectable()
export class UploadsService {
  private readonly uploadDirectory = resolve('uploads');

  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async register(file: UploadedDiskFile, ownerUserId: number) {
    const id = randomUUID();
    try {
      await this.pool.query(
        `INSERT INTO uploads
          (id, owner_user_id, storage_name, original_name, mime_type, size_bytes)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, ownerUserId, file.filename, file.originalname, file.mimetype, file.size],
      );
    } catch (error) {
      await unlink(resolve(this.uploadDirectory, file.filename));
      throw error;
    }

    return {
      id,
      name: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      url: `/api/v1/uploads/${id}`,
    };
  }

  async read(id: string, userId: number) {
    const result = await this.pool.query<{
      storage_name: string;
      original_name: string;
      mime_type: string;
    }>(
      `SELECT storage_name, original_name, mime_type
       FROM uploads u
       WHERE u.id = $1
         AND (
           u.owner_user_id = $2
           OR EXISTS (
             SELECT 1
             FROM tasks t
             JOIN offers o ON o.id = t.offer_id
             WHERE u.id = ANY(t.attachment_ids)
               AND o.owner_user_id = $2
           )
           OR EXISTS (
             SELECT 1
             FROM tasks t
             JOIN applications a ON a.offer_id = t.offer_id
             WHERE u.id = ANY(t.attachment_ids)
               AND a.applicant_user_id = $2
           )
         )`,
      [id, userId],
    );
    const file = result.rows[0];
    if (!file) {
      throw new NotFoundException('Fichier introuvable');
    }

    return {
      stream: createReadStream(resolve(this.uploadDirectory, file.storage_name)),
      name: file.original_name,
      mimeType: file.mime_type,
    };
  }
}
