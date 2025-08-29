// src/components/RealTransferForm.tsx - 真实转账（不调用合约）
import { useState } from 'react';
import { useAccount } from 'wagmi';
import { ethers } from "ethers";

interface RealTransferFormProps {
  onUploadStart: () => void;
  onUploadProgress: (progress: number) => void;
  onUploadComplete: () => void;
  onTransferComplete?: (txData: any) => void; // 转账完成回调
}

// 交易状态枚举
enum TransactionStatus {
  IDLE = 'idle',
  PREPARING = 'preparing',
  WALLET_PENDING = 'wallet_pending', 
  BLOCKCHAIN_PENDING = 'blockchain_pending',
  SUCCESS = 'success',
  ERROR = 'error',
}

export function TransferForm({
  onUploadStart,
  onUploadProgress,
  onUploadComplete,
  onTransferComplete,
}: RealTransferFormProps) {
  const [formData, setFormData] = useState({
    recipient: '',
    amount: '',
    tokenType: 'ETH',
    message: '', // 这个字段用于显示，但不会包含在实际转账中
  });

  const [txStatus, setTxStatus] = useState<TransactionStatus>(TransactionStatus.IDLE);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [txHash, setTxHash] = useState<string>('');

  const { address, isConnected } = useAccount();

  // 执行真实的ETH转账
  const handleEthTransfer = async () => {
    try {
      if (!window.ethereum) {
        throw new Error('未检测到以太坊钱包');
      }

      // 验证输入
      if (!formData.recipient || !formData.amount) {
        throw new Error('请填写收款地址和转账金额');
      }

      if (isNaN(parseFloat(formData.amount)) || parseFloat(formData.amount) <= 0) {
        throw new Error('请输入有效的转账金额');
      }

      // 验证地址格式
      if (!ethers.isAddress(formData.recipient) && !formData.recipient.endsWith('.eth')) {
        throw new Error('请输入有效的以太坊地址或ENS名称');
      }

      setTxStatus(TransactionStatus.PREPARING);
      setErrorMessage('');
      onUploadStart();
      onUploadProgress(10);

      console.log('准备发起转账:', formData);

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      onUploadProgress(25);
      setTxStatus(TransactionStatus.WALLET_PENDING);

      // 构建交易参数
      const txParams: any = {
        to: formData.recipient,
        value: ethers.parseEther(formData.amount),
      };

      // 如果有附言，添加到data字段（作为hex编码）
      if (formData.message) {
        txParams.data = formData.message;
      }

      console.log('发起转账交易:', txParams);

      // 发送交易
      const tx = await signer.sendTransaction(txParams);
      
      console.log("转账交易已发送:", tx.hash);
      setTxHash(tx.hash);
      setTxStatus(TransactionStatus.BLOCKCHAIN_PENDING);
      onUploadProgress(70);

      // 等待交易确认
      console.log("等待交易确认...");
      const receipt = await tx.wait();
      console.log("转账交易确认:", receipt);

      setTxStatus(TransactionStatus.SUCCESS);
      onUploadProgress(100);

      // 构建交易数据传递给父组件
      const transferData = {
        hash: tx.hash,
        from: receipt?.from || address,
        to: formData.recipient,
        value: formData.amount,
        tokenType: formData.tokenType,
        message: formData.message,
        blockNumber: receipt?.blockNumber?.toString(),
        gasUsed: receipt?.gasUsed?.toString(),
        timestamp: new Date().toISOString(),
        receipt: receipt,
      };

      // 通知父组件转账完成
      setTimeout(() => {
        if (onTransferComplete) {
          onTransferComplete(transferData);
        }
      }, 3000);

      setTimeout(() => {
        onUploadComplete();
      }, 2000);

      return tx.hash;

    } catch (error: any) {
      console.error('转账失败:', error);
      setTxStatus(TransactionStatus.ERROR);
      
      // 处理用户取消交易的情况
      if (error.code === 'ACTION_REJECTED' || error.code === 4001) {
        setErrorMessage('用户取消了交易');
      } else if (error.code === 'INSUFFICIENT_FUNDS' || error.code === -32000) {
        setErrorMessage('账户余额不足');
      } else {
        setErrorMessage(error.message || '转账失败，请重试');
      }
      
      onUploadComplete();
      throw error;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isConnected) {
      setErrorMessage('请先连接钱包');
      return;
    }

    try {
      await handleEthTransfer();
    } catch (error) {
      // 错误已在handleEthTransfer中处理
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => {
    setFormData({
      recipient: '',
      amount: '',
      tokenType: 'ETH',
      message: '',
    });
    setTxStatus(TransactionStatus.IDLE);
    setErrorMessage('');
    setTxHash('');
  };

  // 获取按钮状态
  const getButtonState = () => {
    switch (txStatus) {
      case TransactionStatus.PREPARING:
        return { 
          text: '准备转账...', 
          className: 'bg-yellow-500 cursor-not-allowed', 
          disabled: true 
        };
      case TransactionStatus.WALLET_PENDING:
        return { 
          text: '请在钱包中确认转账...', 
          className: 'bg-orange-500 cursor-not-allowed animate-pulse', 
          disabled: true 
        };
      case TransactionStatus.BLOCKCHAIN_PENDING:
        return { 
          text: '转账确认中...', 
          className: 'bg-blue-500 cursor-not-allowed animate-pulse', 
          disabled: true 
        };
      case TransactionStatus.SUCCESS:
        return { 
          text: '转账成功！', 
          className: 'bg-green-500 cursor-not-allowed', 
          disabled: true 
        };
      case TransactionStatus.ERROR:
        return { 
          text: '重新转账', 
          className: 'bg-red-500 hover:bg-red-600', 
          disabled: false 
        };
      default:
        return { 
          text: '发起转账', 
          className: 'bg-blue-500 hover:bg-blue-600', 
          disabled: false 
        };
    }
  };

  if (!isConnected) {
    return (
      <div className="bg-white border rounded-lg p-6 text-center">
        <div className="text-gray-500 mb-4">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">需要连接钱包</h3>
          <p className="mt-1 text-sm text-gray-500">请先连接钱包以发起转账</p>
        </div>
      </div>
    );
  }

  const buttonState = getButtonState();

  return (
    <div className="bg-white border rounded-lg p-6">
      <h2 className="text-lg font-medium text-gray-900 mb-6">发起转账</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              收款账户 *
            </label>
            <input
              type="text"
              name="recipient"
              value={formData.recipient}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              placeholder="输入收款地址或ENS名称"
              disabled={txStatus !== TransactionStatus.IDLE && txStatus !== TransactionStatus.ERROR}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              转账金额 * ({formData.tokenType})
            </label>
            <input
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              placeholder="输入转账金额"
              step="0.000001"
              min="0"
              disabled={txStatus !== TransactionStatus.IDLE && txStatus !== TransactionStatus.ERROR}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              代币种类
            </label>
            <select
              name="tokenType"
              value={formData.tokenType}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              disabled={txStatus !== TransactionStatus.IDLE && txStatus !== TransactionStatus.ERROR}
            >
              <option value="ETH">ETH</option>
              <option value="sepolia">Sepolia ETH</option>
            </select>
          </div>
          {/* <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              转账备注
            </label>
            <input
              type="text"
              name="message"
              value={formData.message}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              placeholder="转账备注"
              disabled={txStatus !== TransactionStatus.IDLE && txStatus !== TransactionStatus.ERROR}
              maxLength={50}
            />
          </div> */}
        </div>

        {/* 转账预览 */}
        {formData.recipient && formData.amount && (
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-900 mb-2">转账预览</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p><span className="font-medium">发送给:</span> {formData.recipient}</p>
              <p><span className="font-medium">金额:</span> {formData.amount} {formData.tokenType}</p>
              {/* {formData.message && <p><span className="font-medium">备注:</span> {formData.message}</p>} */}
            </div>
          </div>
        )}

        {/* 错误信息显示 */}
        {errorMessage && (
          <div className="rounded-md bg-red-50 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-800">{errorMessage}</p>
              </div>
            </div>
          </div>
        )}

        {/* 按钮区域 */}
          {/* onClick={resetForm} */}
        <div className="flex justify-end gap-3">
          {txStatus === TransactionStatus.SUCCESS && (
            <button
              type="button"
              onClick={handleSubmit}
              className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              发起新转账
            </button>
          )}
          
          <button
            type="submit"
            disabled={buttonState.disabled || !formData.recipient || !formData.amount}
            className={`px-6 py-2 text-sm font-medium rounded-md text-white transition-all duration-200 ${buttonState.className}`}
          >
            {/* 加载动画 */}
            {(txStatus === TransactionStatus.PREPARING || 
              txStatus === TransactionStatus.WALLET_PENDING || 
              txStatus === TransactionStatus.BLOCKCHAIN_PENDING) && (
              <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            )}
            
            {/* 成功图标 */}
            {txStatus === TransactionStatus.SUCCESS && (
              <svg className="-ml-1 mr-2 h-4 w-4 text-white inline" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
            
            {buttonState.text}
          </button>
        </div>
      </form>

      {/* 交易哈希显示 */}
      {txHash && (
        <div className="mt-6 rounded-md bg-blue-50 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm text-blue-700">
                交易哈希: <code className="font-mono text-xs bg-blue-100 px-1 py-0.5 rounded">{txHash}</code>
              </p>
              <p className="text-xs text-blue-600 mt-1">
                <a 
                  href={`https://sepolia.etherscan.io/tx/${txHash}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  在 Etherscan 上查看 →
                </a>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 成功状态的详细信息 */}
      {txStatus === TransactionStatus.SUCCESS && (
        <div className="mt-4 rounded-md bg-green-50 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-green-800">转账成功！</h3>
              <p className="text-sm text-green-700 mt-1">
                成功向 {formData.recipient} 转账 {formData.amount} {formData.tokenType}
              </p>
              <p className="text-xs text-green-600 mt-1">
                转账记录将自动出现在下方的记录表格中
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}