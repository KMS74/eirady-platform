'use client';

import type {
  ExpenseCategory,
  ExpenseDetailDto,
  ExpenseDto,
  ExpensesListSummaryDto,
  PaginatedResponseWithSummary,
  PaymentMethod,
  TransactionStatus,
} from '@eirady/shared';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiFetch, buildQueryString } from '@/lib/api/client';

export interface ListExpensesParams {
  propertyId?: string;
  unitId?: string;
  category?: ExpenseCategory;
  paymentMethod?: PaymentMethod;
  status?: TransactionStatus;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function useExpenses(params: ListExpensesParams = {}) {
  return useQuery({
    queryKey: ['expenses', params],
    queryFn: () =>
      apiFetch<
        PaginatedResponseWithSummary<ExpenseDto, ExpensesListSummaryDto>
      >(`/expenses${buildQueryString({ ...params })}`),
    placeholderData: keepPreviousData,
  });
}

export interface CreateExpensePayload {
  propertyId: string;
  unitId?: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  expenseDate: string;
  paymentMethod: PaymentMethod;
  vendor?: string;
  attachmentId?: string;
  idempotencyKey?: string;
}

export function useCreateExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateExpensePayload) =>
      apiFetch<ExpenseDetailDto>('/expenses', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['report'] });
    },
  });
}

export function useReverseExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      expenseId,
      reason,
    }: {
      expenseId: string;
      reason: string;
    }) =>
      apiFetch<ExpenseDetailDto>(`/expenses/${expenseId}/reverse`, {
        method: 'POST',
        body: { reason },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['properties'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['report'] });
    },
  });
}
