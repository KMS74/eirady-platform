import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AttachmentsModule } from '../attachments/attachments.module';
import { AccountController } from './account.controller';
import { AccountDeletionGuard } from './account-deletion.guard';
import { AccountService } from './account.service';

@Module({
  imports: [AttachmentsModule],
  controllers: [AccountController],
  providers: [
    AccountService,
    {
      provide: APP_GUARD,
      useClass: AccountDeletionGuard,
    },
  ],
  exports: [AccountService],
})
export class AccountModule {}
