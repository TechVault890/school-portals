import { withAppTenant } from '../lib/prisma.js';
import { logAudit } from '../lib/audit.js';
import { AppError } from '@sp/shared';
import type { RecordPaymentInput, ListPaymentsQuery } from './schema.js';

export async function recordPaymentService(
  context: { tenantId: string; userId: string; role: string },
  input: RecordPaymentInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const invoice = await tx.invoice.findUnique({
      where: { id: input.invoiceId },
    });
    if (!invoice || invoice.tenantId !== context.tenantId) {
      throw AppError.notFound('Invoice not found.');
    }

    if (invoice.status === 'paid') {
      throw AppError.conflict('Invoice is already paid.');
    }

    const amountCents = BigInt(Math.round(input.amount * 100));
    const invoiceAmountCents = invoice.amountCents;
    const paidSoFar = await tx.payment.aggregate({
      where: { invoiceId: input.invoiceId, status: 'completed' },
      _sum: { amountCents: true },
    });
    const alreadyPaid = paidSoFar._sum.amountCents ?? BigInt(0);
    const remaining = invoiceAmountCents - alreadyPaid;

    if (amountCents > remaining) {
      throw AppError.conflict('Payment amount exceeds remaining balance.');
    }

    const newStatus = alreadyPaid + amountCents >= invoiceAmountCents ? 'paid' : 'partially_paid';

    const payment = await tx.payment.create({
      data: {
        tenantId: context.tenantId,
        invoiceId: input.invoiceId,
        amountCents,
        currency: invoice.currency,
        method: input.method,
        reference: input.reference ?? null,
        status: input.method === 'mpesa' ? 'pending' : 'completed',
        paidAt: input.method !== 'mpesa' ? new Date() : null,
      },
      include: {
        invoice: { select: { invoiceNo: true, amountCents: true, status: true } },
      },
    });

    if (newStatus !== invoice.status) {
      await tx.invoice.update({
        where: { id: input.invoiceId },
        data: { status: newStatus },
      });
    }

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'PAYMENT_RECORDED',
      severity: 'INFO',
      targetType: 'payment',
      targetId: payment.id,
      metadata: { invoiceId: input.invoiceId, amount: input.amount, method: input.method },
    });

    return {
      id: payment.id,
      invoiceId: payment.invoiceId,
      invoiceNo: payment.invoice.invoiceNo,
      amount: Number(payment.amountCents) / 100,
      currency: payment.currency,
      method: payment.method,
      reference: payment.reference,
      status: payment.status,
      paidAt: payment.paidAt,
    };
  });
}

export async function listPaymentsService(
  context: { tenantId: string },
  query: ListPaymentsQuery,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = { tenantId: context.tenantId };
    if (query.invoiceId) where.invoiceId = query.invoiceId;
    if (query.method) where.method = query.method;
    if (query.status) where.status = query.status;

    const [payments, total] = await Promise.all([
      tx.payment.findMany({
        where,
        include: {
          invoice: { select: { invoiceNo: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      tx.payment.count({ where }),
    ]);

    return {
      items: payments.map((p) => ({
        id: p.id,
        invoiceId: p.invoiceId,
        invoiceNo: p.invoice.invoiceNo,
        amount: Number(p.amountCents) / 100,
        currency: p.currency,
        method: p.method,
        reference: p.reference,
        status: p.status,
        paidAt: p.paidAt,
        createdAt: p.createdAt,
      })),
      page,
      pageSize,
      total,
    };
  });
}

export async function completePaymentService(
  context: { tenantId: string; userId: string; role: string },
  paymentId: string,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
      include: { invoice: true },
    });
    if (!payment || payment.tenantId !== context.tenantId) {
      throw AppError.notFound('Payment not found.');
    }

    if (payment.status === 'completed') {
      throw AppError.conflict('Payment is already completed.');
    }

    const updated = await tx.payment.update({
      where: { id: paymentId },
      data: { status: 'completed', paidAt: new Date() },
    });

    const invoiceAmountCents = payment.invoice.amountCents;
    const paidSoFar = await tx.payment.aggregate({
      where: { invoiceId: payment.invoiceId, status: 'completed' },
      _sum: { amountCents: true },
    });
    const totalPaid = paidSoFar._sum.amountCents ?? BigInt(0);
    const newStatus = totalPaid >= invoiceAmountCents ? 'paid' : 'partially_paid';

    if (newStatus !== payment.invoice.status) {
      await tx.invoice.update({
        where: { id: payment.invoiceId },
        data: { status: newStatus },
      });
    }

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'PAYMENT_COMPLETED',
      severity: 'INFO',
      targetType: 'payment',
      targetId: updated.id,
      metadata: { invoiceId: payment.invoiceId },
    });

    return { id: updated.id, status: updated.status };
  });
}

export async function failPaymentService(
  context: { tenantId: string; userId: string; role: string },
  paymentId: string,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
    });
    if (!payment || payment.tenantId !== context.tenantId) {
      throw AppError.notFound('Payment not found.');
    }

    const updated = await tx.payment.update({
      where: { id: paymentId },
      data: { status: 'failed' },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'PAYMENT_FAILED',
      severity: 'WARNING',
      targetType: 'payment',
      targetId: updated.id,
    });

    return { id: updated.id, status: updated.status };
  });
}
