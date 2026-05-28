'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { formatCurrency } from '@/lib/quote-calculator';
import {
  FileText,
  Plus,
  Minus,
  Trash2,
  Calculator,
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react';

interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  unitPrice: number;
  costPrice: number;
  category: string | null;
}

interface QuoteLine {
  productId: string;
  product: Product;
  quantity: number;
  discountPercent: number;
}

interface CalculationResult {
  lines: {
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    discountPercent: number;
    lineTotal: number;
    lineDiscountAmount: number;
  }[];
  totalAmount: number;
  discountPercent: number;
  discountAmount: number;
  finalAmount: number;
  grossMargin: number;
  requiresApproval: boolean;
  approvalThreshold: number;
}

export default function NewQuotePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedLines, setSelectedLines] = useState<QuoteLine[]>([]);
  const [calculation, setCalculation] = useState<CalculationResult | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [globalDiscount, setGlobalDiscount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [productsLoading, setProductsLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (selectedLines.length > 0) {
      calculateQuote();
    } else {
      setCalculation(null);
    }
  }, [selectedLines]);

  async function fetchProducts() {
    try {
      const response = await fetch('/api/products');
      if (response.ok) {
        const data = await response.json();
        setProducts(data.products);
      }
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setProductsLoading(false);
    }
  }

  async function calculateQuote() {
    if (selectedLines.length === 0) return;

    try {
      const response = await fetch('/api/quotes/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lines: selectedLines.map((l) => ({
            productId: l.productId,
            quantity: l.quantity,
            discountPercent: globalDiscount > 0 ? globalDiscount : l.discountPercent,
          })),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setCalculation(data);
      }
    } catch (error) {
      console.error('Failed to calculate:', error);
    }
  }

  function addProduct(product: Product) {
    const existing = selectedLines.find((l) => l.productId === product.id);
    if (existing) {
      setSelectedLines(
        selectedLines.map((l) =>
          l.productId === product.id ? { ...l, quantity: l.quantity + 1 } : l
        )
      );
    } else {
      setSelectedLines([
        ...selectedLines,
        {
          productId: product.id,
          product,
          quantity: 1,
          discountPercent: 0,
        },
      ]);
    }
  }

  function updateQuantity(productId: string, delta: number) {
    setSelectedLines(
      selectedLines
        .map((l) =>
          l.productId === productId
            ? { ...l, quantity: Math.max(1, l.quantity + delta) }
            : l
        )
        .filter((l) => l.quantity > 0)
    );
  }

  function removeLine(productId: string) {
    setSelectedLines(selectedLines.filter((l) => l.productId !== productId));
  }

  async function handleCreateQuote() {
    if (!customerName.trim()) {
      setError('请输入客户名称');
      return;
    }

    if (selectedLines.length === 0) {
      setError('请至少选择一个产品');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
          notes: notes.trim() || undefined,
          lines: selectedLines.map((l) => ({
            productId: l.productId,
            quantity: l.quantity,
            discountPercent: globalDiscount > 0 ? globalDiscount : l.discountPercent,
          })),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/quotes/${data.quote.id}`);
      } else {
        const errorData = await response.json();
        setError(errorData.error || '创建报价失败');
      }
    } catch (err) {
      setError('创建报价时发生错误');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <button
          onClick={() => router.back()}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          返回
        </button>
        <h1 className="text-2xl font-bold text-gray-900">新建报价</h1>
        <p className="text-gray-600 mt-1">选择产品、配置折扣、生成报价单</p>
      </div>

      {error && (
        <div className="mb-6 bg-danger-50 border border-danger-200 text-danger-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">客户信息</h2>
            </div>
            <div className="card-content grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">客户名称 *</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="input"
                  placeholder="请输入客户名称"
                />
              </div>
              <div>
                <label className="label">联系邮箱</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="input"
                  placeholder="请输入邮箱"
                />
              </div>
              <div>
                <label className="label">联系电话</label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="input"
                  placeholder="请输入电话"
                />
              </div>
              <div className="md:col-span-2">
                <label className="label">备注</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="input min-h-[80px]"
                  placeholder="可选备注信息"
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">已选产品</h2>
              <div className="flex items-center space-x-2">
                <label className="label mb-0">统一折扣：</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={globalDiscount}
                  onChange={(e) => setGlobalDiscount(Number(e.target.value))}
                  className="input w-24 text-center"
                />
                <span className="text-gray-600">%</span>
              </div>
            </div>
            <div className="card-content">
              {selectedLines.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>请从右侧产品列表中选择产品</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>产品</th>
                        <th className="text-center">单价</th>
                        <th className="text-center">数量</th>
                        <th className="text-center">折扣</th>
                        <th className="text-right">小计</th>
                        <th className="text-center">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedLines.map((line) => {
                        const lineTotal =
                          line.product.unitPrice *
                          line.quantity *
                          (1 - (globalDiscount > 0 ? globalDiscount : line.discountPercent) / 100);
                        return (
                          <tr key={line.productId}>
                            <td>
                              <div>
                                <p className="font-medium text-gray-900">{line.product.name}</p>
                                <p className="text-sm text-gray-500">SKU: {line.product.sku}</p>
                              </div>
                            </td>
                            <td className="text-center">{formatCurrency(line.product.unitPrice)}</td>
                            <td>
                              <div className="flex items-center justify-center space-x-2">
                                <button
                                  onClick={() => updateQuantity(line.productId, -1)}
                                  className="w-8 h-8 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <span className="w-8 text-center font-medium">{line.quantity}</span>
                                <button
                                  onClick={() => updateQuantity(line.productId, 1)}
                                  className="w-8 h-8 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-100"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                            <td className="text-center">
                              {globalDiscount > 0
                                ? `${globalDiscount}%`
                                : `${line.discountPercent}%`}
                            </td>
                            <td className="text-right font-medium">{formatCurrency(lineTotal)}</td>
                            <td className="text-center">
                              <button
                                onClick={() => removeLine(line.productId)}
                                className="text-danger-600 hover:text-danger-700"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <Calculator className="w-5 h-5 mr-2" />
                价格计算
              </h2>
            </div>
            <div className="card-content">
              {calculation ? (
                <div className="space-y-4">
                  {calculation.requiresApproval && (
                    <div className="bg-warning-50 border border-warning-200 rounded-lg p-4 flex items-start space-x-3">
                      <AlertTriangle className="w-5 h-5 text-warning-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-warning-800">需要主管审批</p>
                        <p className="text-sm text-warning-700">
                          当前折扣 {calculation.discountPercent}% 超过自动审批阈值 {calculation.approvalThreshold}%，
                          提交后需要主管审批才能转合同。
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-600">原价总额</p>
                      <p className="text-xl font-bold text-gray-900">
                        {formatCurrency(calculation.totalAmount)}
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-600">折扣比例</p>
                      <p className="text-xl font-bold text-danger-600">
                        -{calculation.discountPercent.toFixed(1)}%
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-600">优惠金额</p>
                      <p className="text-xl font-bold text-danger-600">
                        -{formatCurrency(calculation.discountAmount)}
                      </p>
                    </div>
                    <div className="bg-primary-50 rounded-lg p-4">
                      <p className="text-sm text-primary-600">折后总价</p>
                      <p className="text-xl font-bold text-primary-700">
                        {formatCurrency(calculation.finalAmount)}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">预估毛利率</span>
                      <span
                        className={`font-bold ${
                          calculation.grossMargin >= 20
                            ? 'text-success-600'
                            : calculation.grossMargin >= 10
                            ? 'text-warning-600'
                            : 'text-danger-600'
                        }`}
                      >
                        {calculation.grossMargin.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  选择产品后将显示价格计算
                </div>
              )}
            </div>
            <div className="card-footer flex justify-end space-x-3">
              <button onClick={() => router.back()} className="btn-secondary">
                取消
              </button>
              <button
                onClick={handleCreateQuote}
                disabled={isSubmitting || selectedLines.length === 0}
                className="btn-primary"
              >
                {isSubmitting ? '创建中...' : '创建报价单'}
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">产品列表</h2>
            </div>
            <div className="card-content max-h-[600px] overflow-y-auto">
              {productsLoading ? (
                <div className="text-center py-8 text-gray-500">加载中...</div>
              ) : (
                <div className="space-y-3">
                  {products.map((product) => {
                    const isSelected = selectedLines.some((l) => l.productId === product.id);
                    return (
                      <div
                        key={product.id}
                        onClick={() => addProduct(product)}
                        className={`p-4 rounded-lg border cursor-pointer transition-all ${
                          isSelected
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{product.name}</p>
                            <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                            {product.category && (
                              <p className="text-xs text-gray-400 mt-1">{product.category}</p>
                            )}
                          </div>
                          <div className="text-right ml-4">
                            <p className="font-bold text-primary-600">
                              {formatCurrency(product.unitPrice)}
                            </p>
                            {isSelected && (
                              <span className="text-xs text-primary-600">已选择</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
