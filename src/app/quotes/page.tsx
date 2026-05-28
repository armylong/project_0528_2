'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { StatusDisplayNames, StatusColors, QuoteStatusType } from '@/lib/quote-status-machine';
import {
  FileText,
  Plus,
  Filter,
  ArrowLeft,
  Eye,
  CheckCircle,
  XCircle,
  FileCheck,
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
  contract: {
    id: string;
    contractNumber: string;
  } | null;
}

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: 'draft', label: '草稿' },
  { value: 'pending_approval', label: '待审批' },
  { value: 'approved', label: '已通过' },
  { value: 'rejected', label: '已驳回' },
  { value: 'contracted', label: '已转合同' },
];

export default function QuotesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [quotesLoading, setQuotesLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState<string>(
    searchParams.get('status') || ''
  );

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      fetchQuotes();
    }
  }, [user, selectedStatus]);

  async function fetchQuotes() {
    setQuotesLoading(true);
    try {
      const url = selectedStatus
        ? `/api/quotes?status=${selectedStatus}`
        : '/api/quotes';
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setQuotes(data.quotes);
      }
    } catch (error) {
      console.error('Failed to fetch quotes:', error);
    } finally {
      setQuotesLoading(false);
    }
  }

  function formatCurrency(amount: number) {
    return amount.toLocaleString('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
    });
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('zh-CN');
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">报价列表</h1>
            <p className="text-gray-600 mt-1">查看和管理所有报价单</p>
          </div>
          <Link href="/quotes/new" className="btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            新建报价
          </Link>
        </div>
      </div>

      <div className="card mb-6">
        <div className="card-content flex flex-wrap items-center gap-4">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600">状态筛选：</span>
          </div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="select w-48"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {selectedStatus && (
            <button
              onClick={() => setSelectedStatus('')}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              清除筛选
            </button>
          )}
        </div>
      </div>

      <div className="card">
        {quotesLoading ? (
          <div className="card-content text-center py-12 text-gray-500">
            加载中...
          </div>
        ) : quotes.length === 0 ? (
          <div className="card-content text-center py-12">
            <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500 mb-4">暂无报价单</p>
            <Link href="/quotes/new" className="btn-primary">
              <Plus className="w-4 h-4 mr-2" />
              创建第一个报价
            </Link>
          </div>
        ) : (
          <div className="table-wrapper rounded-t-none border-t-0">
            <table className="table">
              <thead>
                <tr>
                  <th>报价单号</th>
                  <th>客户名称</th>
                  <th>金额</th>
                  <th>折扣</th>
                  <th>毛利率</th>
                  <th>状态</th>
                  <th>创建时间</th>
                  {user.role === 'MANAGER' && <th>创建人</th>}
                  <th className="text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => (
                  <tr key={quote.id}>
                    <td>
                      <Link
                        href={`/quotes/${quote.id}`}
                        className="font-medium text-primary-600 hover:text-primary-700"
                      >
                        {quote.quoteNumber}
                      </Link>
                    </td>
                    <td>
                      <div>
                        <p className="font-medium text-gray-900">{quote.customerName}</p>
                      </div>
                    </td>
                    <td className="font-medium text-gray-900">
                      {formatCurrency(quote.finalAmount)}
                    </td>
                    <td className="text-danger-600">
                      {quote.discountPercent > 0 ? `-${quote.discountPercent}%` : '-'}
                    </td>
                    <td>
                      <span
                        className={`font-medium ${
                          quote.grossMargin >= 20
                            ? 'text-success-600'
                            : quote.grossMargin >= 10
                            ? 'text-warning-600'
                            : 'text-danger-600'
                        }`}
                      >
                        {quote.grossMargin.toFixed(1)}%
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${StatusColors[quote.status]}`}>
                        {StatusDisplayNames[quote.status]}
                      </span>
                    </td>
                    <td className="text-gray-500">{formatDate(quote.createdAt)}</td>
                    {user.role === 'MANAGER' && (
                      <td className="text-gray-600">{quote.seller.name}</td>
                    )}
                    <td className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Link
                          href={`/quotes/${quote.id}`}
                          className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg"
                          title="查看详情"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        {quote.status === 'approved' && (
                          <Link
                            href={`/contracts/generate?quoteId=${quote.id}`}
                            className="p-2 text-gray-500 hover:text-success-600 hover:bg-success-50 rounded-lg"
                            title="生成合同"
                          >
                            <FileCheck className="w-4 h-4" />
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
