'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import {
  StatusDisplayNames,
  StatusColors,
  canTransition,
  QuoteStatusType,
} from '@/lib/quote-status-machine';
import { formatCurrency } from '@/lib/quote-calculator';
import {
  ArrowLeft,
  FileText,
  Eye,
  CheckCircle,
  XCircle,
  AlertTriangle,
  DollarSign,
  TrendingDown,
} from 'lucide-react';

interface Quote {
  id: string;
  quoteNumber: string;
  status: QuoteStatusType;
  totalAmount: number;
  discountPercent: number;
  finalAmount: number;
  grossMargin: number;
  customerName: string;
  seller: {
    id: string;
    name: string;
    username: string;
  };
  createdAt: string;
  submittedAt: string | null;
  lines: {
    id: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    discountPercent: number;
    lineTotal: number;
  }[];
}

export default function ApprovalsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [rejectData, setRejectData] = useState<{
    quoteId: string;
    comments: string;
  } | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
    if (!authLoading && user && user.role !== 'MANAGER') {
      router.push('/');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && user.role === 'MANAGER') {
      fetchPendingApprovals();
    }
  }, [user]);

  async function fetchPendingApprovals() {
    setLoading(true);
    try {
      const response = await fetch('/api/quotes?status=pending_approval');
      if (response.ok) {
        const data = await response.json();
        setQuotes(data.quotes);
      }
    } catch (error) {
      console.error('Failed to fetch quotes:', error);
      setError('加载待审批报价失败');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(quoteId: string) {
    setProcessingIds((prev) => new Set(prev).add(quoteId));
    setError('');

    try {
      const response = await fetch(`/api/quotes/${quoteId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comments: '' }),
      });

      if (response.ok) {
        setQuotes((prev) => prev.filter((q) => q.id !== quoteId));
      } else {
        const errorData = await response.json();
        setError(errorData.error || '审批失败');
      }
    } catch (err) {
      setError('审批时发生错误');
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(quoteId);
        return next;
      });
    }
  }

  async function handleConfirmReject() {
    if (!rejectData) return;

    setProcessingIds((prev) => new Set(prev).add(rejectData.quoteId));
    setError('');

    try {
      const response = await fetch(`/api/quotes/${rejectData.quoteId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comments: rejectData.comments }),
      });

      if (response.ok) {
        setQuotes((prev) => prev.filter((q) => q.id !== rejectData.quoteId));
        setRejectData(null);
      } else {
        const errorData = await response.json();
        setError(errorData.error || '驳回失败');
      }
    } catch (err) {
      setError('驳回时发生错误');
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(rejectData.quoteId);
        return next;
      });
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('zh-CN');
  }

  if (authLoading || !user) {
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
        <h1 className="text-2xl font-bold text-gray-900">审批管理</h1>
        <p className="text-gray-600 mt-1">审批或驳回待处理的报价单</p>
      </div>

      {error && (
        <div className="mb-6 bg-danger-50 border border-danger-200 text-danger-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card">
          <div className="card-content text-center py-12 text-gray-500">
            加载中...
          </div>
        </div>
      ) : quotes.length === 0 ? (
        <div className="card">
          <div className="card-content text-center py-12">
            <CheckCircle className="w-12 h-12 mx-auto mb-3 text-success-300" />
            <p className="text-gray-500">暂无待审批的报价单</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {quotes.map((quote) => {
            const isProcessing = processingIds.has(quote.id);
            const isHighDiscount = quote.discountPercent > 5;
            const isLowMargin = quote.grossMargin < 15;

            return (
              <div key={quote.id} className="card">
                <div className="card-header flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <Link
                      href={`/quotes/${quote.id}`}
                      className="text-lg font-semibold text-primary-600 hover:text-primary-700"
                    >
                      {quote.quoteNumber}
                    </Link>
                    <span className={`badge ${StatusColors[quote.status]}`}>
                      {StatusDisplayNames[quote.status]}
                    </span>
                  </div>
                  <div className="text-sm text-gray-500">
                    提交时间：{quote.submittedAt ? formatDate(quote.submittedAt) : '-'}
                  </div>
                </div>

                <div className="card-content">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div>
                      <p className="text-sm text-gray-500">客户名称</p>
                      <p className="font-medium text-gray-900">{quote.customerName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">销售</p>
                      <p className="font-medium text-gray-900">{quote.seller.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">折扣比例</p>
                      <p
                        className={`font-bold ${
                          isHighDiscount ? 'text-danger-600' : 'text-gray-900'
                        }`}
                      >
                        {quote.discountPercent}%
                        {isHighDiscount && (
                          <span className="ml-1 text-xs">(超阈值)</span>
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">毛利率</p>
                      <p
                        className={`font-bold ${
                          isLowMargin ? 'text-danger-600' : 'text-success-600'
                        }`}
                      >
                        {quote.grossMargin.toFixed(1)}%
                        {isLowMargin && (
                          <span className="ml-1 text-xs">(偏低)</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {(isHighDiscount || isLowMargin) && (
                    <div className="mb-6 bg-warning-50 border border-warning-200 rounded-lg p-4">
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="w-5 h-5 text-warning-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="font-medium text-warning-800">风险提示</p>
                          <ul className="text-sm text-warning-700 mt-1 space-y-1">
                            {isHighDiscount && (
                              <li className="flex items-center">
                                <TrendingDown className="w-4 h-4 mr-1" />
                                折扣 {quote.discountPercent}% 超过自动审批阈值 5%
                              </li>
                            )}
                            {isLowMargin && (
                              <li className="flex items-center">
                                <DollarSign className="w-4 h-4 mr-1" />
                                毛利率 {quote.grossMargin.toFixed(1)}% 低于建议值 15%
                              </li>
                            )}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mb-6">
                    <p className="text-sm font-medium text-gray-700 mb-2">产品明细</p>
                    <div className="table-wrapper">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>产品</th>
                            <th className="text-center">数量</th>
                            <th className="text-right">单价</th>
                            <th className="text-center">折扣</th>
                            <th className="text-right">小计</th>
                          </tr>
                        </thead>
                        <tbody>
                          {quote.lines.map((line) => (
                            <tr key={line.id}>
                              <td>
                                <p className="font-medium text-gray-900">{line.productName}</p>
                                <p className="text-sm text-gray-500">SKU: {line.sku}</p>
                              </td>
                              <td className="text-center">{line.quantity}</td>
                              <td className="text-right">{formatCurrency(line.unitPrice)}</td>
                              <td className="text-center">
                                {line.discountPercent > 0 ? `${line.discountPercent}%` : '-'}
                              </td>
                              <td className="text-right font-medium">
                                {formatCurrency(line.lineTotal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                    <div className="flex items-center space-x-6">
                      <div>
                        <span className="text-sm text-gray-500">原价：</span>
                        <span className="font-medium text-gray-900">
                          {formatCurrency(quote.totalAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-sm text-gray-500">优惠：</span>
                        <span className="font-medium text-danger-600">
                          -{formatCurrency(quote.totalAmount - quote.finalAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-sm text-gray-500">总价：</span>
                        <span className="text-lg font-bold text-primary-600">
                          {formatCurrency(quote.finalAmount)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Link
                        href={`/quotes/${quote.id}`}
                        className="btn-outline"
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        查看详情
                      </Link>
                      <button
                        onClick={() =>
                          setRejectData({ quoteId: quote.id, comments: '' })
                        }
                        disabled={isProcessing}
                        className="btn-danger"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        {isProcessing ? '处理中...' : '驳回'}
                      </button>
                      <button
                        onClick={() => handleApprove(quote.id)}
                        disabled={isProcessing}
                        className="btn-success"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        {isProcessing ? '处理中...' : '通过'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {rejectData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="card w-full max-w-md mx-4">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">驳回报价</h2>
            </div>
            <div className="card-content">
              <label className="label">驳回原因 *</label>
              <textarea
                value={rejectData.comments}
                onChange={(e) =>
                  setRejectData({ ...rejectData, comments: e.target.value })
                }
                className="input min-h-[100px]"
                placeholder="请填写驳回原因"
                required
              />
            </div>
            <div className="card-footer flex justify-end space-x-3">
              <button
                onClick={() => setRejectData(null)}
                className="btn-secondary"
              >
                取消
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={!rejectData.comments.trim()}
                className="btn-danger"
              >
                确认驳回
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
