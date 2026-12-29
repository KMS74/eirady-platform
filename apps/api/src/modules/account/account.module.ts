import { Module } from '@nestjs/common';
import { AttachmentsModule } from '@/modules/attachments/attachments.module.js';
import { AccountController } from './account.controller.js';
import { AccountDeletionGuard } from './account-deletion.guard.js';
import { AccountService } from './account.service.js';

@Module({
  imports: [AttachmentsModule],
  controllers: [AccountController],
  providers: [AccountService, AccountDeletionGuard],
  exports: [AccountService, AccountDeletionGuard],
})
export class AccountModule {}
