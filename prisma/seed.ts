import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('开始初始化数据库...');

  const hashedPasswordSeller = await bcrypt.hash('seller123', 10);
  const hashedPasswordManager = await bcrypt.hash('manager123', 10);

  const seller = await prisma.user.upsert({
    where: { username: 'seller' },
    update: {},
    create: {
      username: 'seller',
      password: hashedPasswordSeller,
      name: '张三',
      role: UserRole.SELLER,
    },
  });

  const manager = await prisma.user.upsert({
    where: { username: 'manager' },
    update: {},
    create: {
      username: 'manager',
      password: hashedPasswordManager,
      name: '李四',
      role: UserRole.MANAGER,
    },
  });

  console.log('用户创建完成:');
  console.log('  销售: seller / seller123');
  console.log('  主管: manager / manager123');

  const products = [
    {
      sku: 'IND-001',
      name: '工业机器人手臂 IR-100',
      description: '六轴工业机器人，适用于焊接、装配、搬运等场景',
      unitPrice: 85000.00,
      costPrice: 52000.00,
      category: '工业机器人',
    },
    {
      sku: 'IND-002',
      name: '自动化控制系统 ACS-500',
      description: 'PLC可编程控制器，支持多种通讯协议',
      unitPrice: 32000.00,
      costPrice: 18000.00,
      category: '控制系统',
    },
    {
      sku: 'IND-003',
      name: '伺服电机驱动套装 SM-DRIVE',
      description: '1.5KW伺服电机+驱动器，高精度定位',
      unitPrice: 15800.00,
      costPrice: 9500.00,
      category: '电机驱动',
    },
    {
      sku: 'IND-004',
      name: '机器视觉检测系统 VIS-200',
      description: '2K分辨率工业相机+视觉检测软件',
      unitPrice: 45000.00,
      costPrice: 28000.00,
      category: '视觉检测',
    },
    {
      sku: 'IND-005',
      name: '工业安全光栅 SG-16',
      description: '16点安全光幕，防护高度320mm',
      unitPrice: 8500.00,
      costPrice: 4800.00,
      category: '安全设备',
    },
    {
      sku: 'IND-006',
      name: '工业以太网交换机 ES-24G',
      description: '24口千兆工业级交换机，支持PoE',
      unitPrice: 12500.00,
      costPrice: 7200.00,
      category: '网络设备',
    },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: p,
    });
  }

  console.log('产品创建完成，共', products.length, '个工业设备产品');

  const allProducts = await prisma.product.findMany();
  
  for (const product of allProducts) {
    await prisma.priceRule.createMany({
      data: [
        {
          productId: product.id,
          minQuantity: 1,
          discountPercent: 5.00,
          requiresApproval: false,
          approvalThreshold: 5.00,
        },
        {
          productId: product.id,
          minQuantity: 1,
          discountPercent: 10.00,
          requiresApproval: true,
          approvalThreshold: 10.00,
        },
      ],
      skipDuplicates: true,
    });
  }

  console.log('价格规则创建完成');
  console.log('  - 折扣 <= 5%: 无需审批');
  console.log('  - 折扣 > 5%: 需要主管审批');
  console.log('数据库初始化完成!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
