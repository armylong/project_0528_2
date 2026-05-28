import { prisma } from '@/lib/prisma';
import { apiResponse, requireAuth } from '@/app/api/utils';

export async function GET() {
  const { session, error } = await requireAuth();
  if (error) return error;

  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { sku: 'asc' },
  });

  return apiResponse({
    products: products.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      description: p.description,
      unitPrice: Number(p.unitPrice),
      costPrice: Number(p.costPrice),
      category: p.category,
    })),
  });
}
