import { prisma } from './prisma';
import { Quote } from '@prisma/client';

export function generateContractNumber(): string {
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, '0');
  return `CT-${year}${month}-${random}`;
}

export async function getOrCreateContract(
  quoteId: string,
  userId: string
): Promise<{
  contractId: string;
  contractNumber: string;
  isNew: boolean;
  previewText: string;
}> {
  const existingContract = await prisma.contract.findUnique({
    where: { quoteId },
    include: {
      quote: {
        include: {
          lines: {
            include: { product: true },
            orderBy: { sortOrder: 'asc' },
          },
          seller: true,
        },
      },
    },
  });

  if (existingContract) {
    return {
      contractId: existingContract.id,
      contractNumber: existingContract.contractNumber,
      isNew: false,
      previewText: existingContract.previewText || '',
    };
  }

  const quote = await prisma.quote.findUnique({
    where: { id: quoteId },
    include: {
      lines: {
        include: { product: true },
        orderBy: { sortOrder: 'asc' },
      },
      seller: true,
    },
  });

  if (!quote) {
    throw new Error('报价不存在');
  }

  const contractNumber = generateContractNumber();
  const previewText = generateContractPreview(quote, contractNumber);

  const contract = await prisma.contract.create({
    data: {
      contractNumber,
      quoteId: quote.id,
      status: 'draft',
      customerName: quote.customerName,
      totalAmount: quote.totalAmount,
      discountPercent: quote.discountPercent,
      finalAmount: quote.finalAmount,
      previewText,
      createdById: userId,
    },
  });

  await prisma.quote.update({
    where: { id: quoteId },
    data: {
      status: 'contracted',
    },
  });

  return {
    contractId: contract.id,
    contractNumber,
    isNew: true,
    previewText,
  };
}

function generateContractPreview(quote: any, contractNumber: string): string {
  const today = new Date().toLocaleDateString('zh-CN');

  let linesText = '';
  let index = 1;

  for (const line of quote.lines) {
    const lineTotal = Number(line.lineTotal).toLocaleString('zh-CN', {
      style: 'currency',
      currency: 'CNY',
    });
    linesText += `
    第${index}条：${line.product.name}（SKU: ${line.product.sku}）
        数量：${line.quantity} 台
        单价：¥${Number(line.unitPrice).toLocaleString('zh-CN')}
        折扣：${Number(line.discountPercent).toFixed(2)}%
        小计：${lineTotal}
`;
    index++;
  }

  const totalAmount = Number(quote.totalAmount).toLocaleString('zh-CN', {
    style: 'currency',
    currency: 'CNY',
  });
  const finalAmount = Number(quote.finalAmount).toLocaleString('zh-CN', {
    style: 'currency',
    currency: 'CNY',
  });

  return `
================================================================================
                                工 业 设 备 销 售 合 同
================================================================================

合同编号：${contractNumber}
签订日期：${today}

--------------------------------------------------------------------------------
                                一、合同双方
--------------------------------------------------------------------------------

甲方（买方）：${quote.customerName}
乙方（卖方）：某工业设备有限公司

--------------------------------------------------------------------------------
                                二、产品明细
--------------------------------------------------------------------------------
${linesText}
--------------------------------------------------------------------------------
                                三、价格与付款
--------------------------------------------------------------------------------

报价单号：${quote.quoteNumber}
原价总额：${totalAmount}
折扣比例：${Number(quote.discountPercent).toFixed(2)}%
折后总额：${finalAmount}

付款方式：合同签订后 30 天内付清全款

--------------------------------------------------------------------------------
                                四、交货条款
--------------------------------------------------------------------------------

1. 交货地点：甲方指定地点
2. 交货时间：合同签订后 45 天内
3. 运输方式：乙方负责运输及保险

--------------------------------------------------------------------------------
                                五、质量保证
--------------------------------------------------------------------------------

1. 产品质量符合国家相关标准及乙方出厂标准
2. 质保期为产品验收合格之日起 12 个月
3. 质保期内非人为损坏，乙方负责免费维修或更换

--------------------------------------------------------------------------------
                                六、违约责任
--------------------------------------------------------------------------------

1. 甲方逾期付款，每日按逾期金额的 0.1% 支付违约金
2. 乙方逾期交货，每日按逾期交货金额的 0.1% 支付违约金

--------------------------------------------------------------------------------
                                七、争议解决
--------------------------------------------------------------------------------

因本合同引起的争议，双方应友好协商解决；协商不成的，任何一方可
向乙方所在地人民法院提起诉讼。

--------------------------------------------------------------------------------
                                八、合同生效
--------------------------------------------------------------------------------

本合同自双方签字盖章之日起生效。本合同一式两份，双方各执一份，
具有同等法律效力。

甲方（盖章）：____________________
代表签字：____________________
日期：___________

乙方（盖章）：某工业设备有限公司
代表签字：____________________（${quote.seller.name}）
日期：___________

================================================================================
【本合同为草案预览，仅供参考，正式合同需双方签字盖章后生效】
================================================================================
`;
}
