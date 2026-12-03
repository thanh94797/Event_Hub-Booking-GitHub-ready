import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

export interface ChargeResult {
  ok: boolean;
  providerTxnId?: string;
}

/**
 * Cổng thanh toán. Bản hiện tại chỉ có "mock": luôn thanh toán thành công ngay.
 * Để tích hợp MoMo / VNPay / ZaloPay: tạo link thanh toán ở `charge` (trả về trạng thái pending),
 * rồi xác nhận qua webhook của nhà cung cấp và gọi TicketsService.markPaid.
 */
@Injectable()
export class PaymentsService {
  readonly providers = ['mock'] as const;

  async charge(provider: string, _amount: number): Promise<ChargeResult> {
    if (provider !== 'mock') return { ok: false };
    return { ok: true, providerTxnId: `MOCK-${randomUUID()}` };
  }

  async refund(provider: string, _txnId: string | null, _amount: number): Promise<boolean> {
    return provider === 'mock';
  }
}
