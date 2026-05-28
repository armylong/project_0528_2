'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { formatCurrency } from '@/lib/quote-calculator';
import {
  ArrowLeft,
  FileCheck,
  FileText,
  Download,
  Copy,
  Check,
} from 'lucide-react';

interface Contract {
  id: string;
  contractNumber: string;
  status: string;
  customerName: string;
  totalAmount: number;
  discountPercent: number;
  finalAmount: number;
  previewText: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
    username: string;
  };
  quote: {
    id: string;
    quoteNumber: string;
    status: string;
    customerName: string;
    seller: {
      id: string;
      name: string;
    };
    lines: {
      id: string;
      productName: string;
      sku: string;
      quantity: number;
      unitPrice: number;
      discountPercent: number;
      lineTotal: number;
    }[];
  } | null;
}

export default function ContractDetailPage({ params }: { params: { contractId: string } }) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      fetchContract();
    }
  }, [user, params.contractId]);

  async function fetchContract() {
    setLoading(true);
    try {
      const response = await fetch(`/api/contracts/${params.contractId}`);
      if (response.ok) {
        const data = await response.json();
        setContract(data.contract);
      } else if (response.status === 404) {
        setError('合同不存在');
      } else if (response.status === 403) {
        setError('无权访问此合同');
      }
    } catch (error) {
      console.error('Failed to fetch contract:', error);
      setError('加载合同失败');
    } finally {
      setLoading(false);
    }
  }

  async function copyContractNumber() {
    if (contract) {
      await navigator.clipboard.writeText(contract.contractNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function printPreview() {
    window.print();
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('zh-CN');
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

  if (error && !contract) {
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

  if (!contract) {
    return null;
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
            <h1 className="text-2xl font-bold text-gray-900">合同草案</h1>
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-gray-600">合同编号：</span>
              <span className="font-mono font-medium text-primary-600">
                {contract.contractNumber}
              </span>
              <button
                onClick={copyContractNumber}
                className="p-1 text-gray-400 hover:text-gray-600"
                title="复制合同编号"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-success-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            {contract.quote && (
              <Link
                href={`/quotes/${contract.quote.id}`}
                className="btn-outline"
              >
                <FileText className="w-4 h-4 mr-2" />
                查看报价
              </Link>
            )}
            <button onClick={printPreview} className="btn-secondary">
              <Download className="w-4 h-4 mr-2" />
              打印预览
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">合同信息</h2>
            </div>
            <div className="card-content space-y-3">
              <div>
                <p className="text-sm text-gray-500">状态</p>
                <p className="font-medium text-gray-900">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-700">
                    草案
                  </span>
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">客户名称</p>
                <p className="font-medium text-gray-900">{contract.customerName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">创建人</p>
                <p className="font-medium text-gray-900">{contract.createdBy.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">创建时间</p>
                <p className="font-medium text-gray-900">{formatDate(contract.createdAt)}</p>
              </div>
              <div className="pt-4 border-t border-gray-200 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">原价总额</span>
                  <span className="font-medium">{formatCurrency(contract.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">折扣比例</span>
                  <span className="font-medium text-danger-600">-{contract.discountPercent}%</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-gray-200">
                  <span className="text-gray-900 font-semibold">合同金额</span>
                  <span className="text-lg font-bold text-primary-600">
                    {formatCurrency(contract.finalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {contract.quote && (
            <div className="card">
              <div className="card-header">
                <h2 className="text-lg font-semibold text-gray-900">产品明细</h2>
              </div>
              <div className="card-content">
                <div className="space-y-3">
                  {contract.quote.lines.map((line) => (
                    <div key={line.id} className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900">{line.productName}</p>
                        <p className="text-sm text-gray-500">
                          {line.quantity} 台 × {formatCurrency(line.unitPrice)}
                          {line.discountPercent > 0 && ` (${line.discountPercent}% off)`}
                        </p>
                      </div>
                      <p className="font-medium text-gray-900">
                        {formatCurrency(line.lineTotal)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2">
          <div className="card">
            <div className="card-header flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <FileCheck className="w-5 h-5 mr-2 text-primary-600" />
                合同文本预览
              </h2>
              <div className="text-sm text-gray-500">
                <span className="inline-block w-2 h-2 bg-warning-500 rounded-full mr-1"></span>
                草案预览，仅供参考
              </div>
            </div>
            <div className="card-content">
              {contract.previewText ? (
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <pre className="whitespace-pre-wrap font-mono text-sm text-gray-800 leading-relaxed">
                    {contract.previewText}
                  </pre>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  暂无合同预览文本
                </div>
              )}
            </div>
            <div className="card-footer bg-gray-50">
              <div className="flex items-center justify-between text-sm text-gray-500">
                <div className="flex items-center space-x-4">
                  <span className="inline-flex items-center">
                    <span className="w-3 h-3 bg-success-500 rounded-full mr-2"></span>
                    合同编号已生成
                  </span>
                  <span className="inline-flex items-center">
                    <span className="w-3 h-3 bg-warning-500 rounded-full mr-2"></span>
                    等待双方签字盖章
                  </span>
                </div>
                <p>提示：此为系统生成的合同草案，正式合同需双方签字盖章后生效</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
