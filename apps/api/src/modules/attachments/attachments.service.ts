import {
  CreateBucketCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  AttachmentDownloadUrlDto,
  AttachmentDto,
  AttachmentEntityType,
  DeleteAttachmentResponseDto,
} from '@eirady/shared';
import { AuditAction, type Attachment, type Prisma } from '@prisma/client';
import { createHash, randomUUID } from 'crypto';
import type { EnvConfig } from '@/config/env.config.js';
import { PrismaService } from '@/database/prisma.service.js';
import { AuditLogsService } from '@/modules/audit-logs/audit-logs.service.js';
import { EntitlementsService } from '@/modules/billing/entitlements.service.js';
import { validateAttachmentBuffer } from './domain/file-validator.js';

export interface UploadedBufferFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const PRESIGNED_TTL_SECONDS = 900;

@Injectable()
export class AttachmentsService {
  private readonly logger = new Logger(AttachmentsService.name);
  private readonly s3: S3Client;
  private readonly bucket: string;
  private bucketEnsured = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly auditLogs: AuditLogsService,
    private readonly entitlementsService: EntitlementsService,
  ) {
    this.bucket = this.configService.get('S3_BUCKET', { infer: true });
    this.s3 = new S3Client({
      endpoint: this.configService.get('S3_ENDPOINT', { infer: true }),
      region: this.configService.get('S3_REGION', { infer: true }),
      forcePathStyle: this.configService.get('S3_FORCE_PATH_STYLE', {
        infer: true,
      }),
      credentials: {
        accessKeyId: this.configService.get('S3_ACCESS_KEY', { infer: true }),
        secretAccessKey: this.configService.get('S3_SECRET_KEY', {
          infer: true,
        }),
      },
    });
  }

  toDto(attachment: Attachment, downloadUrl?: string): AttachmentDto {
    return {
      id: attachment.id,
      entityType: attachment.entityType as AttachmentEntityType,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      createdAt: attachment.createdAt.toISOString(),
      ...(downloadUrl ? { downloadUrl } : {}),
    };
  }

  /**
   * Signs an already-loaded Attachment entity without executing a redundant DB lookup (M3).
   */
  async toSignedDto(attachment: Attachment): Promise<AttachmentDto> {
    const downloadUrl = await this.createSignedDownloadUrl(attachment);
    return this.toDto(attachment, downloadUrl);
  }

  async upload(
    ownerId: string,
    entityType: AttachmentEntityType,
    file: UploadedBufferFile | undefined,
    options?: { bypassQuota?: boolean },
  ): Promise<AttachmentDto> {
    if (!file || !file.buffer) {
      throw new BadRequestException('A file upload is required');
    }

    const validated = validateAttachmentBuffer(file.buffer, file.originalname);
    if (!options?.bypassQuota) {
      await this.entitlementsService.assertStorageAvailable(
        ownerId,
        file.buffer.length,
      );
    }
    const checksumSha256 = createHash('sha256')
      .update(file.buffer)
      .digest('hex');
    const objectId = randomUUID();
    const storageKey = `owners/${ownerId}/${entityType.toLowerCase()}/${objectId}.${validated.extension}`;

    await this.ensureBucketExists();

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
        Body: file.buffer,
        ContentType: validated.detectedMimeType,
        ContentLength: file.buffer.length,
      }),
    );

    let created: Attachment;
    try {
      created = await this.prisma.$transaction(async (tx) => {
        if (!options?.bypassQuota) {
          await this.entitlementsService.assertStorageAvailable(
            ownerId,
            file.buffer.length,
            tx,
          );
        }

        const attachment = await tx.attachment.create({
          data: {
            ownerId,
            uploadedByUserId: ownerId,
            entityType,
            originalName: validated.sanitizedOriginalName,
            mimeType: validated.detectedMimeType,
            sizeBytes: file.buffer.length,
            storageBucket: this.bucket,
            storageKey,
            checksumSha256,
          },
        });

        await this.auditLogs.record(
          {
            ownerId,
            actorUserId: ownerId,
            entityType: 'ATTACHMENT',
            entityId: attachment.id,
            action: AuditAction.CREATE,
            afterSnapshot: {
              entityType: attachment.entityType,
              originalName: attachment.originalName,
              mimeType: attachment.mimeType,
              sizeBytes: attachment.sizeBytes,
            },
          },
          tx,
        );

        return attachment;
      });
    } catch (error) {
      // Clean up the newly uploaded S3 object if transactional quota check or DB insert fails
      await this.s3
        .send(
          new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: storageKey,
          }),
        )
        .catch((cleanupErr) => {
          this.logger.warn(
            `Failed cleaning up orphaned S3 object ${storageKey}: ${
              cleanupErr instanceof Error
                ? cleanupErr.message
                : String(cleanupErr)
            }`,
          );
        });
      throw error;
    }

    const downloadUrl = await this.createSignedDownloadUrl(created);
    return this.toDto(created, downloadUrl);
  }

  async assertOwnedAttachment(
    ownerId: string,
    attachmentId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Attachment> {
    const client = tx ?? this.prisma;
    const attachment = await client.attachment.findFirst({
      where: { id: attachmentId, ownerId },
    });
    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }
    return attachment;
  }

  async getDownloadUrl(
    ownerId: string,
    attachmentId: string,
  ): Promise<AttachmentDownloadUrlDto> {
    const attachment = await this.assertOwnedAttachment(ownerId, attachmentId);
    const downloadUrl = await this.createSignedDownloadUrl(attachment);

    return {
      id: attachment.id,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      downloadUrl,
      expiresInSeconds: PRESIGNED_TTL_SECONDS,
    };
  }

  async remove(
    ownerId: string,
    attachmentId: string,
  ): Promise<DeleteAttachmentResponseDto> {
    const attachment = await this.prisma.attachment.findFirst({
      where: { id: attachmentId, ownerId },
      include: {
        leases: { select: { id: true, status: true } },
        payments: { select: { id: true } },
        depositTransactions: { select: { id: true } },
        expenses: { select: { id: true } },
        inspection: { select: { id: true, status: true } },
        inspectionItem: {
          select: {
            id: true,
            inspection: { select: { status: true } },
          },
        },
        inspectionAddendum: { select: { id: true } },
        inspectionSignatures: { select: { id: true } },
        maintenanceRequest: { select: { id: true, status: true } },
      },
    });

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    const hasNonDraftLease = attachment.leases.some(
      (lease) => lease.status !== 'DRAFT',
    );
    const hasFinalizedInspection =
      attachment.inspection?.status === 'FINALIZED' ||
      attachment.inspectionItem?.inspection.status === 'FINALIZED' ||
      Boolean(attachment.inspectionAddendum) ||
      attachment.inspectionSignatures.length > 0;
    const hasResolvedMaintenance =
      attachment.maintenanceRequest?.status === 'RESOLVED';
    if (
      hasNonDraftLease ||
      hasFinalizedInspection ||
      hasResolvedMaintenance ||
      attachment.payments.length > 0 ||
      attachment.depositTransactions.length > 0 ||
      attachment.expenses.length > 0
    ) {
      throw new ConflictException(
        'Cannot delete an attachment linked to a posted financial record, finalized inspection, or non-draft lease',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      if (attachment.leases.length > 0) {
        await tx.lease.updateMany({
          where: {
            id: { in: attachment.leases.map((l) => l.id) },
            ownerId,
            status: 'DRAFT',
          },
          data: { contractAttachmentId: null },
        });
      }

      await tx.attachment.delete({
        where: { id: attachment.id },
      });

      await this.auditLogs.record(
        {
          ownerId,
          actorUserId: ownerId,
          entityType: 'ATTACHMENT',
          entityId: attachment.id,
          action: AuditAction.DELETE,
          beforeSnapshot: {
            entityType: attachment.entityType,
            originalName: attachment.originalName,
            mimeType: attachment.mimeType,
            sizeBytes: attachment.sizeBytes,
          },
        },
        tx,
      );
    });

    try {
      await this.s3.send(
        new DeleteObjectCommand({
          Bucket: attachment.storageBucket,
          Key: attachment.storageKey,
        }),
      );
    } catch (error) {
      this.logger.warn(
        `Deleted DB attachment ${attachment.id}, but S3 object cleanup warned: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return {
      id: attachment.id,
      deleted: true,
      freedBytes: attachment.sizeBytes,
    };
  }

  private async createSignedDownloadUrl(
    attachment: Attachment,
  ): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: attachment.storageBucket,
      Key: attachment.storageKey,
      ResponseContentDisposition: `inline; filename="${encodeURIComponent(attachment.originalName)}"`,
      ResponseContentType: attachment.mimeType,
    });

    return getSignedUrl(this.s3, command, {
      expiresIn: PRESIGNED_TTL_SECONDS,
    });
  }

  async getPresignedUrlForKey(
    storageKey: string,
    originalName: string,
    mimeType: string,
    ttlSeconds = 86400,
    bucket?: string,
  ): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: bucket || this.bucket,
      Key: storageKey,
      ResponseContentDisposition: `inline; filename="${encodeURIComponent(originalName)}"`,
      ResponseContentType: mimeType,
    });
    return getSignedUrl(this.s3, command, { expiresIn: ttlSeconds });
  }

  async deleteOwnerPrefix(ownerId: string): Promise<number> {
    const prefix = `owners/${ownerId}/`;
    let deletedCount = 0;
    let continuationToken: string | undefined;

    try {
      do {
        const listRes = await this.s3.send(
          new ListObjectsV2Command({
            Bucket: this.bucket,
            Prefix: prefix,
            ContinuationToken: continuationToken,
          }),
        );
        const keys = (listRes.Contents ?? [])
          .map((item) => item.Key)
          .filter((k): k is string => Boolean(k));

        if (keys.length > 0) {
          await this.s3.send(
            new DeleteObjectsCommand({
              Bucket: this.bucket,
              Delete: {
                Objects: keys.map((Key) => ({ Key })),
                Quiet: true,
              },
            }),
          );
          deletedCount += keys.length;
        }
        continuationToken = listRes.IsTruncated
          ? listRes.NextContinuationToken
          : undefined;
      } while (continuationToken);
    } catch (error) {
      this.logger.warn(
        `S3 prefix cleanup for owner ${ownerId} warned: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return deletedCount;
  }

  async checkHealth(): Promise<boolean> {
    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
      return true;
    } catch {
      return false;
    }
  }

  private async ensureBucketExists(): Promise<void> {
    if (this.bucketEnsured) {
      return;
    }

    const nodeEnv = this.configService.get('NODE_ENV', { infer: true });
    if (nodeEnv === 'production') {
      this.bucketEnsured = true;
      return;
    }

    try {
      await this.s3.send(new HeadBucketCommand({ Bucket: this.bucket }));
      this.bucketEnsured = true;
    } catch {
      this.logger.log(`Creating S3 bucket "${this.bucket}"...`);
      await this.s3.send(new CreateBucketCommand({ Bucket: this.bucket }));
      this.bucketEnsured = true;
    }
  }
}
