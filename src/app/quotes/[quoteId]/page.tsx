'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import {
  StatusDisplayNames,
  StatusColors,
  canTransition,
  getAvailableActions,
  QuoteStatusType,
} from '@/lib/quote-status-machine';
import { formatCurrency } from '@/lib/quote-calculator';
import {
  ArrowLeft,
  FileText,
  Send,
  CheckCircle,
  XCircle,
  FileCheck,
  Clock,
  User,
} from 'lucide-react';

interface Quote {
  id: string;
  quoteNumber: string;
  status: QuoteStatusType;
  totalAmount: number;
  discountPercent: number;
  discountAmount: number;
  finalAmount: number;
  grossMargin: number;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  notes: string | null;
  seller: {
    id: string;
    name: string;
    username: string;
  };
  createdAt: string;
  submittedAt: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  lines: {
    id: string;
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    discountPercent: number;
    lineTotal: number;
  }[];
  approvals: {
    id: string;
    action: string;
    comments: string | null;
    manager: {
      id: string;
      name: string;
    };
    createdAt: string;
  }[];
  contract: {
    id: string;
    contractNumber: string;
    status: string;
    createdAt: string;
  } | null;
}

export default function QuoteDetailPage({ params }: { params: { quoteId: string } }) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingContract, setIsGeneratingContract] = useState(false);
  const [rejectComments, setRejectComments] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      fetchQuote();
    }
  }, [user, params.quoteId]);

  async function fetchQuote() {
    setLoading(true);
    try {
      const response = await fetch(`/api/quotes/${params.quoteId}`);
      if (response.ok) {
        const data = await response.json();
        setQuote(data.quote);
      } else if (response.status === 404) {
        setError('报价不存在');
      } else if (response.status === 403) {
        setError('无权访问此报价');
      }
    } catch (error) {
      console.error('Failed to fetch quote:', error);
      setError('加载报价失败');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    if (!quote) return;
    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch(`/api/quotes/${params.quoteId}/submit`, {
        method: 'POST',
      });

      if (response.ok) {
        fetchQuote();
      } else {
        const errorData = await response.json();
        setError(errorData.error || '提交失败');
      }
    } catch (err) {
      setError('提交时发生错误');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleApprove() {
    if (!quote) return;
    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch(`/api/quotes/${params.quoteId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comments: '' }),
      });

      if (response.ok) {
        fetchQuote();
      } else {
        const errorData = await response.json();
        setError(errorData.error || '审批失败');
      }
    } catch (err) {
      setError('审批时发生错误');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleReject() {
    if (!quote || !rejectComments.trim()) return;
    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch(`/api/quotes/${params.quoteId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comments: rejectComments }),
      });

      if (response.ok) {
        setShowRejectModal(false);
        setRejectComments('');
        fetchQuote();
      } else {
        const errorData = await response.json();
        setError(errorData.error || '驳回失败');
      }
    } catch (err) {
      setError('驳回时发生错误');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGenerateContract() {
    if (!quote) return;
    
    if (quote.contract) {
      router.push(`/contracts/${quote.contract.id}`);
      return;
    }

    setIsGeneratingContract(true);
    setError('');

    try {
      const response = await fetch('/api/contracts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId: quote.id }),
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/contracts/${data.contract.id}`);
      } else {
        const errorData = await response.json();
        setError(errorData.error || '生成合同失败');
      }
    } catch (err) {
      setError('生成合同时发生错误');
    } finally {
      setIsGeneratingContract(false);
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleString('zh-CN');
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (error && !quote) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="card">
          <div className="card-content text-center py-12">
            <p className="text-danger-600 text-lg">{error}</p>
            <button
              onClick={() => router.back()}
              className="btn-secondary mt-4"
            >
              返回
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!quote) {
    return null;
  }

  const availableActions = getAvailableActions(quote.status, user.role);
  const canSubmit = availableActions.includes('submit');
  const canApprove = availableActions.includes('approve');
  const canReject = availableActions.includes('reject');
  const canContract = availableActions.includes('contract');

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
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                报价详情 - {quote.quoteNumber}
              </h1>
              <p className="text-gray-600 mt-1">客户：{quote.customerName}</p>
            </div>
            <span className={`badge ${StatusColors[quote.status]} text-sm px-3 py-1`}>
              {StatusDisplayNames[quote.status]}
            </span>
          </div>
          <div className="flex items-center space-x-3">
            {canSubmit && (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting}
                className="btn-primary"
              >
                <Send className="w-4 h-4 mr-2" />
                {isSubmitting ? '提交中...' : '提交审批'}
              </button>
            )}
            {canApprove && (
              <button
                onClick={handleApprove}
                disabled={isSubmitting}
                className="btn-success"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                {isSubmitting ? '审批中...' : '通过审批'}
              </button>
            )}
            {canReject && (
              <button
                onClick={() => setShowRejectModal(true)}
                disabled={isSubmitting}
                className="btn-danger"
              >
                <XCircle className="w-4 h-4 mr-2" />
                驳回
              </button>
            )}
            {(canContract || quote.contract) && (
              <button
                onClick={handleGenerateContract}
                disabled={isGeneratingContract}
                className="btn-primary"
              >
                <FileCheck className="w-4 h-4 mr-2" />
                {isGeneratingContract ? '生成中...' : quote.contract ? '查看合同' : '生成合同'}
              </button>
            )}
          </div>
        </div>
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
              <h2 className="text-lg font-semibold text-gray-900">产品明细</h2>
            </div>
            <div className="card-content">
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>产品</th>
                      <th className="text-right">单价</th>
                      <th className="text-center">数量</th>
                      <th className="text-center">折扣</th>
                      <th className="text-right">小计</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quote.lines.map((line) => (
                      <tr key={line.id}>
                        <td>
                          <div>
                            <p className="font-medium text-gray-900">{line.productName}</p>
                            <p className="text-sm text-gray-500">SKU: {line.sku}</p>
                          </div>
                        </td>
                        <td className="text-right">{formatCurrency(line.unitPrice)}</td>
                        <td className="text-center">{line.quantity}</td>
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
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">价格汇总</h2>
            </div>
            <div className="card-content">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600">原价总额</p>
                  <p className="text-xl font-bold text-gray-900">
                    {formatCurrency(quote.totalAmount)}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600">折扣比例</p>
                  <p className="text-xl font-bold text-danger-600">
                    -{quote.discountPercent}%
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600">优惠金额</p>
                  <p className="text-xl font-bold text-danger-600">
                    -{formatCurrency(quote.discountAmount)}
                  </p>
                </div>
                <div className="bg-primary-50 rounded-lg p-4">
                  <p className="text-sm text-primary-600">折后总价</p>
                  <p className="text-xl font-bold text-primary-700">
                    {formatCurrency(quote.finalAmount)}
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">预估毛利率</span>
                  <span
                    className={`text-lg font-bold ${
                      quote.grossMargin >= 20
                        ? 'text-success-600'
                        : quote.grossMargin >= 10
                        ? 'text-warning-600'
                        : 'text-danger-600'
                    }`}
                  >
                    {quote.grossMargin.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {quote.approvals.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="text-lg font-semibold text-gray-900">审批记录</h2>
              </div>
              <div className="card-content">
                <div className="space-y-4">
                  {quote.approvals.map((approval) => (
                    <div
                      key={approval.id}
                      className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg"
                    >
                      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                        <User className="w-5 h-5 text-gray-500" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-gray-900">
                            {approval.manager.name}
                          </p>
                          <p className="text-sm text-gray-500">
                            {formatDate(approval.createdAt)}
                          </p>
                        </div>
                        <p className="text-sm mt-1">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              approval.action === 'APPROVE'
                                ? 'bg-success-100 text-success-700'
                                : 'bg-danger-100 text-danger-700'
                            }`}
                          >
                            {approval.action === 'APPROVE' ? '通过' : '驳回'}
                          </span>
                        </p>
                        {approval.comments && (
                          <p className="text-sm text-gray-600 mt-2">{approval.comments}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">客户信息</h2>
            </div>
            <div className="card-content space-y-3">
              <div>
                <p className="text-sm text-gray-500">客户名称</p>
                <p className="font-medium text-gray-900">{quote.customerName}</p>
              </div>
              {quote.customerEmail && (
                <div>
                  <p className="text-sm text-gray-500">联系邮箱</p>
                  <p className="text-gray-900">{quote.customerEmail}</p>
                </div>
              )}
              {quote.customerPhone && (
                <div>
                  <p className="text-sm text-gray-500">联系电话</p>
                  <p className="text-gray-900">{quote.customerPhone}</p>
                </div>
              )}
              {quote.notes && (
                <div>
                  <p className="text-sm text-gray-500">备注</p>
                  <p className="text-gray-900">{quote.notes}</p>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">状态时间线</h2>
            </div>
            <div className="card-content">
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                    <FileText className="w-4 h-4 text-gray-500" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">创建报价</p>
                    <p className="text-sm text-gray-500">
                      {quote.seller.name} · {formatDate(quote.createdAt)}
                    </p>
                  </div>
                </div>

                {quote.submittedAt && (
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-full bg-warning-100 flex items-center justify-center">
                      <Send className="w-4 h-4 text-warning-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">提交审批</p>
                      <p className="text-sm text-gray-500">{formatDate(quote.submittedAt)}</p>
                    </div>
                  </div>
                )}

                {quote.approvedAt && (
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-full bg-success-100 flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-success-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">审批通过</p>
                      <p className="text-sm text-gray-500">{formatDate(quote.approvedAt)}</p>
                    </div>
                  </div>
                )}

                {quote.rejectedAt && (
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-full bg-danger-100 flex items-center justify-center">
                      <XCircle className="w-4 h-4 text-danger-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">审批驳回</p>
                      <p className="text-sm text-gray-500">{formatDate(quote.rejectedAt)}</p>
                    </div>
                  </div>
                )}

                {quote.contract && (
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                      <FileCheck className="w-4 h-4 text-primary-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">已转合同</p>
                      <p className="text-sm text-primary-600">{quote.contract.contractNumber}</p>
                      <p className="text-sm text-gray-500">
                        {formatDate(quote.contract.createdAt)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">创建人</h2>
            </div>
            <div className="card-content">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
                  <User className="w-6 h-6 text-primary-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{quote.seller.name}</p>
                  <p className="text-sm text-gray-500">@{quote.seller.username}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="card w-full max-w-md mx-4">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">驳回报价</h2>
            </div>
            <div className="card-content">
              <label className="label">驳回原因 *</label>
              <textarea
                value={rejectComments}
                onChange={(e) => setRejectComments(e.target.value)}
                className="input min-h-[100px]"
                placeholder="请填写驳回原因"
                required
              />
            </div>
            <div className="card-footer flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectComments('');
                }}
                className="btn-secondary"
              >
                取消
              </button>
              <button
                onClick={handleReject}
                disabled={isSubmitting || !rejectComments.trim()}
                className="btn-danger"
              >
                {isSubmitting ? '处理中...' : '确认驳回'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
