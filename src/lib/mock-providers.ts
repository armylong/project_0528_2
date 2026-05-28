export interface EmailMessage {
  to: string;
  subject: string;
  body: string;
}

export interface EmailResult {
  success: boolean;
  messageId: string;
  mock: true;
}

export async function sendMockEmail(message: EmailMessage): Promise<EmailResult> {
  console.log('=== Mock Email Provider ===');
  console.log('To:', message.to);
  console.log('Subject:', message.subject);
  console.log('Body:');
  console.log(message.body);
  console.log('===========================');

  return {
    success: true,
    messageId: `mock-email-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    mock: true,
  };
}

export interface PDFRequest {
  content: string;
  filename: string;
}

export interface PDFResult {
  success: boolean;
  blobUrl: string;
  mock: true;
  previewText: string;
}

export async function generateMockPDF(request: PDFRequest): Promise<PDFResult> {
  console.log('=== Mock PDF Provider ===');
  console.log('Filename:', request.filename);
  console.log('Content preview:', request.content.substring(0, 200) + '...');
  console.log('=========================');

  return {
    success: true,
    blobUrl: `mock://pdf/${request.filename}`,
    mock: true,
    previewText: request.content,
  };
}

export interface ESignatureRequest {
  documentId: string;
  signers: { name: string; email: string; role: string }[];
}

export interface ESignatureResult {
  success: boolean;
  envelopeId: string;
  status: string;
  mock: true;
}

export async function createMockESignature(
  request: ESignatureRequest
): Promise<ESignatureResult> {
  console.log('=== Mock E-Signature Provider ===');
  console.log('Document ID:', request.documentId);
  console.log('Signers:', JSON.stringify(request.signers, null, 2));
  console.log('=================================');

  return {
    success: true,
    envelopeId: `mock-esign-${Date.now()}`,
    status: 'sent',
    mock: true,
  };
}

export interface FileStorageRequest {
  key: string;
  content: Buffer | string;
  contentType?: string;
}

export interface FileStorageResult {
  success: boolean;
  key: string;
  url: string;
  mock: true;
}

export async function storeMockFile(
  request: FileStorageRequest
): Promise<FileStorageResult> {
  console.log('=== Mock Object Storage Provider ===');
  console.log('Key:', request.key);
  console.log('Content-Type:', request.contentType || 'application/octet-stream');
  console.log('=====================================');

  return {
    success: true,
    key: request.key,
    url: `mock://storage/${request.key}`,
    mock: true,
  };
}

export async function sendQuoteSubmittedNotification(
  quoteNumber: string,
  customerName: string,
  discountPercent: number,
  finalAmount: number,
  managerEmails: string[]
): Promise<void> {
  const subject = `报价审批申请 - ${quoteNumber}`;
  const body = `
报价单号：${quoteNumber}
客户名称：${customerName}
折扣比例：${discountPercent.toFixed(2)}%
最终金额：¥${finalAmount.toLocaleString('zh-CN')}

此报价包含超过自动审批阈值的折扣，需要您的审批。
请登录系统查看详情并进行审批操作。

--
报价配置与合同生成系统
  `;

  for (const email of managerEmails) {
    await sendMockEmail({
      to: email,
      subject,
      body,
    });
  }
}

export async function sendQuoteApprovedNotification(
  quoteNumber: string,
  customerName: string,
  sellerEmail: string
): Promise<void> {
  const subject = `报价已通过审批 - ${quoteNumber}`;
  const body = `
报价单号：${quoteNumber}
客户名称：${customerName}

您提交的报价已通过主管审批。
现在可以将此报价转换为正式合同。

--
报价配置与合同生成系统
  `;

  await sendMockEmail({
    to: sellerEmail,
    subject,
    body,
  });
}

export async function sendQuoteRejectedNotification(
  quoteNumber: string,
  customerName: string,
  reason: string,
  sellerEmail: string
): Promise<void> {
  const subject = `报价被驳回 - ${quoteNumber}`;
  const body = `
报价单号：${quoteNumber}
客户名称：${customerName}
驳回原因：${reason}

您提交的报价已被主管驳回。
请修改报价后重新提交。

--
报价配置与合同生成系统
  `;

  await sendMockEmail({
    to: sellerEmail,
    subject,
    body,
  });
}
