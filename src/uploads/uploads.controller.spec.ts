import { BadRequestException, StreamableFile } from '@nestjs/common';
import type { Response } from 'express';
import type { AuthenticatedUser } from '../auth/auth.types';
import { UploadsController } from './uploads.controller';
import type { UploadsService } from './uploads.service';

const USER: AuthenticatedUser = { id: 12, email: 'provider@example.com', role: 'PROVIDER' };
const UPLOADED = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'cv.pdf',
  size: 1024,
  mimeType: 'application/pdf',
  url: '/api/v1/uploads/00000000-0000-4000-8000-000000000001',
};

describe('US-13 Endpoints des pièces jointes', () => {
  it('Given no uploaded file, When the upload endpoint is called, Then the request is rejected', async () => {
    const service = { register: jest.fn() };
    const controller = new UploadsController(service as unknown as UploadsService);

    const promise = controller.upload(undefined, USER);

    await expect(promise).rejects.toBeInstanceOf(BadRequestException);
  });

  it('Given a valid uploaded file, When the upload endpoint is called, Then the metadata is wrapped in data', async () => {
    const service = { register: jest.fn().mockResolvedValue(UPLOADED) };
    const controller = new UploadsController(service as unknown as UploadsService);

    const result = await controller.upload(
      { filename: 'stored', originalname: 'cv.pdf', mimetype: 'application/pdf', size: 1024 },
      USER,
    );

    expect(result).toEqual({ data: UPLOADED });
  });

  it('Given an accessible file, When the download endpoint is called, Then the attachment headers are set', async () => {
    const service = {
      read: jest.fn().mockResolvedValue({
        stream: { mockedStream: true },
        name: 'cv été.pdf',
        mimeType: 'application/pdf',
      }),
    };
    const controller = new UploadsController(service as unknown as UploadsService);
    const response = { setHeader: jest.fn() };

    const result = await controller.download(
      '00000000-0000-4000-8000-000000000001',
      response as unknown as Response,
      USER,
    );

    expect({
      headers: response.setHeader.mock.calls,
      isStream: result instanceof StreamableFile,
    }).toEqual({
      headers: [
        ['Content-Type', 'application/pdf'],
        ['Content-Disposition', "attachment; filename*=UTF-8''cv%20%C3%A9t%C3%A9.pdf"],
      ],
      isStream: true,
    });
  });
});
