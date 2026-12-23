import { NotFoundException } from '@nestjs/common';
import type { Pool } from 'pg';
import { UploadsService } from './uploads.service';

jest.mock('node:fs', () => ({
  createReadStream: jest.fn(() => ({ mockedStream: true })),
}));

jest.mock('node:fs/promises', () => ({
  unlink: jest.fn().mockResolvedValue(undefined),
}));

const FILE = {
  filename: 'stored-name',
  originalname: 'cv.pdf',
  mimetype: 'application/pdf',
  size: 1024,
};

describe('US-12 Téléversement des pièces jointes', () => {
  it('Given a stored file, When it is registered, Then its metadata and access URL are returned', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [] });
    const service = new UploadsService({ query } as unknown as Pool);

    const result = await service.register(FILE, 12);

    expect(result).toMatchObject({
      name: 'cv.pdf',
      size: 1024,
      mimeType: 'application/pdf',
      url: expect.stringMatching(/^\/api\/v1\/uploads\//),
    });
  });

  it('Given a database failure, When a file is registered, Then the error is propagated', async () => {
    const query = jest.fn().mockRejectedValueOnce(new Error('database down'));
    const service = new UploadsService({ query } as unknown as Pool);

    const promise = service.register(FILE, 12);

    await expect(promise).rejects.toThrow('database down');
  });

  it('Given an unknown file id, When the file is read, Then the file is reported as missing', async () => {
    const query = jest.fn().mockResolvedValueOnce({ rows: [] });
    const service = new UploadsService({ query } as unknown as Pool);

    const promise = service.read('00000000-0000-4000-8000-000000000001', 12);

    await expect(promise).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given an accessible file, When the file is read, Then its stream and metadata are returned', async () => {
    const query = jest.fn().mockResolvedValueOnce({
      rows: [{ storage_name: 'stored-name', original_name: 'cv.pdf', mime_type: 'application/pdf' }],
    });
    const service = new UploadsService({ query } as unknown as Pool);

    const result = await service.read('00000000-0000-4000-8000-000000000001', 12);

    expect(result).toMatchObject({
      name: 'cv.pdf',
      mimeType: 'application/pdf',
      stream: { mockedStream: true },
    });
  });
});
