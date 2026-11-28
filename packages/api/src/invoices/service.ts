import { withAppTenant } from '../lib/prisma.js';
import { logAudit } from '../lib/audit.js';
import { AppError } from '@sp/shared';
import type { CreateInvoiceInput, UpdateInvoiceInput, ListInvoicesQuery } from './schema.js';

export async function createInvoiceService(
  context: { tenantId: string; userId: string; role: string },
  input: CreateInvoiceInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const student = await tx.student.findUnique({
      where: { id: input.studentId },
    });
    if (!student || student.tenantId !== context.tenantId) {
      throw AppError.notFound('Student not found.');
    }

    const invoiceNo = `INV-${Date.now()}`;
    const amountCents = BigInt(Math.round(input.amount * 100));

    const invoice = await tx.invoice.create({
      data: {
        tenantId: context.tenantId,
        studentId: input.studentId,
        invoiceNo,
        description: input.description,
        amountCents,
        dueDate: new Date(input.dueDate),
        status: 'unpaid',
      },
      include: {
        student: { select: { admissionNo: true, user: { select: { email: true } } } },
      },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'INVOICE_CREATED',
      severity: 'INFO',
      targetType: 'invoice',
      targetId: invoice.id,
      metadata: { invoiceNo, studentId: input.studentId, amount: input.amount },
    });

    return {
      id: invoice.id,
      invoiceNo: invoice.invoiceNo,
      studentId: invoice.studentId,
      studentEmail: invoice.student.user.email,
      studentAdmissionNo: invoice.student.admissionNo,
      description: invoice.description,
      amount: Number(invoice.amountCents) / 100,
      currency: invoice.currency,
      status: invoice.status,
      dueDate: invoice.dueDate,
    };
  });
}

export async function listInvoicesService(
  context: { tenantId: string },
  query: ListInvoicesQuery,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = { tenantId: context.tenantId };
    if (query.studentId) where.studentId = query.studentId;
    if (query.status) where.status = query.status;

    const [invoices, total] = await Promise.all([
      tx.invoice.findMany({
        where,
        include: {
          student: { select: { admissionNo: true, user: { select: { email: true } } } },
          _count: { select: { payments: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      tx.invoice.count({ where }),
    ]);

    return {
      items: invoices.map((i) => ({
        id: i.id,
        invoiceNo: i.invoiceNo,
        studentId: i.studentId,
        studentEmail: i.student.user.email,
        studentAdmissionNo: i.student.admissionNo,
        description: i.description,
        amount: Number(i.amountCents) / 100,
        currency: i.currency,
        status: i.status,
        dueDate: i.dueDate,
        createdAt: i.createdAt,
      })),
      page,
      pageSize,
      total,
    };
  });
}

export async function updateInvoiceService(
  context: { tenantId: string; userId: string; role: string },
  input: UpdateInvoiceInput,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const invoice = await tx.invoice.findUnique({
      where: { id: input.invoiceId },
    });
    if (!invoice || invoice.tenantId !== context.tenantId) {
      throw AppError.notFound('Invoice not found.');
    }

    const updateData: Record<string, unknown> = {};
    if (input.description !== undefined) {
      updateData.description = input.description;
    }
    if (input.amount !== undefined) {
      updateData.amountCents = BigInt(Math.round(input.amount * 100));
    }
    if (input.status !== undefined) {
      updateData.status = input.status;
    }
    if (input.dueDate !== undefined) {
      updateData.dueDate = new Date(input.dueDate);
    }

    const updated = await tx.invoice.update({
      where: { id: input.invoiceId },
      data: updateData,
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'INVOICE_UPDATED',
      severity: 'INFO',
      targetType: 'invoice',
      targetId: updated.id,
      metadata: { changes: updateData },
    });

    return {
      id: updated.id,
      invoiceNo: updated.invoiceNo,
      amount: Number(updated.amountCents) / 100,
      status: updated.status,
    };
  });
}

export async function voidInvoiceService(
  context: { tenantId: string; userId: string; role: string },
  invoiceId: string,
) {
  return withAppTenant(context.tenantId, async (tx) => {
    const invoice = await tx.invoice.findUnique({
      where: { id: invoiceId },
    });
    if (!invoice || invoice.tenantId !== context.tenantId) {
      throw AppError.notFound('Invoice not found.');
    }

    if (invoice.status === 'paid') {
      throw AppError.conflict('Cannot void a paid invoice.');
    }

    const updated = await tx.invoice.update({
      where: { id: invoiceId },
      data: { status: 'voided' },
    });

    await logAudit(tx, {
      tenantId: context.tenantId,
      actorId: context.userId,
      action: 'INVOICE_VOIDED',
      severity: 'WARNING',
      targetType: 'invoice',
      targetId: updated.id,
    });

    return { id: updated.id, status: updated.status };
  });
}
