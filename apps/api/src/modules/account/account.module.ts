import { Module } from '@nestjs/common';
import { AttachmentsModule } from '../attachments/attachments.module';
import { AccountController } from './account.controller';
import { AccountDeletionGuard } from './account-deletion.guard';
import { AccountService } from './account.service';

@Module({
  imports: [AttachmentsModule],
  controllers: [AccountController],
  providers: [AccountService, AccountDeletionGuard],
  exports: [AccountService, AccountDeletionGuard],
})
export class AccountModule {}
