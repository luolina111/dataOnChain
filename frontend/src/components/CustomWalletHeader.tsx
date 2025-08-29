
import { useState, useRef, useEffect } from 'react';
import { useAccount, useDisconnect, useSwitchChain, useChainId, useBalance } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { mainnet, polygon, arbitrum, optimism, base, sepolia } from 'wagmi/chains';
import { ethers } from "ethers";


const supportedChains = [
  { ...mainnet, name: 'Ethereum', symbol: 'ETH' },
  // { ...polygon, name: 'Polygon', symbol: 'MATIC' },
  // { ...arbitrum, name: 'Arbitrum', symbol: 'ETH' },
  // { ...optimism, name: 'Optimism', symbol: 'ETH' },
  // { ...base, name: 'Base', symbol: 'ETH' },
  { ...sepolia, name: 'Sepolia', symbol: 'ETH' },
];

export function CustomWalletHeader() {
  const [isChainDropdownOpen, setIsChainDropdownOpen] = useState(false);
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const chainDropdownRef = useRef<HTMLDivElement>(null);
  const accountDropdownRef = useRef<HTMLDivElement>(null);

  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const chainId = useChainId();

  // 获取余额
  const { data: balance } = useBalance({
    address: address,
  });

  const currentChain = supportedChains.find(chain => chain.id === chainId) || supportedChains[0];

  // 关闭下拉菜单当点击外部时
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (chainDropdownRef.current && !chainDropdownRef.current.contains(event.target as Node)) {
        setIsChainDropdownOpen(false);
      }
      if (accountDropdownRef.current && !accountDropdownRef.current.contains(event.target as Node)) {
        setIsAccountDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 格式化地址显示
  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  // 复制地址到剪贴板
  const copyAddress = async () => {
    if (address) {
      try {
        await navigator.clipboard.writeText(address);
        alert('地址已复制到剪贴板');
      } catch (err) {
        console.error('复制失败:', err);
      }
    }
  };

  // 获取链图标颜色
  const getChainColor = (chainId: number) => {
    const colors: Record<number, string> = {
      [mainnet.id]: 'bg-blue-500',
      [polygon.id]: 'bg-purple-500',
      [arbitrum.id]: 'bg-blue-400',
      [optimism.id]: 'bg-red-500',
      [base.id]: 'bg-blue-600',
      [sepolia.id]: 'bg-yellow-500',
    };
    return colors[chainId] || 'bg-gray-500';
  };

  const handleConnect = async () => {
    if (!window.ethereum) {
      alert("请先安装 MetaMask！");
      return;
    }
    const provider = new ethers.BrowserProvider(window.ethereum);
    // 请求用户授权连接钱包
    await provider.send("eth_requestAccounts", []);
    // 获取 signer（当前用户的钱包）
    const signer = await provider.getSigner();

    return { provider, signer };

  }

  if (!isConnected) {
    return (
      <div className="flex items-center">
        {/* <ConnectButton /> */}
        <button 
          className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleConnect}
        >连接钱包</button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {/* 链切换下拉菜单 */}
      <div className="relative" ref={chainDropdownRef}>
        <button
          onClick={() => setIsChainDropdownOpen(!isChainDropdownOpen)}
          className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        >
          <div className={`w-3 h-3 rounded-full ${getChainColor(chainId)}`}></div>
          <span className="text-sm font-medium">{currentChain.name}</span>
          <svg
            className={`w-4 h-4 transition-transform duration-200 ${isChainDropdownOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* 链选择下拉菜单 */}
        {isChainDropdownOpen && (
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
            {supportedChains.map((chain) => (
              <button
                key={chain.id}
                onClick={() => {
                  switchChain({ chainId: chain.id });
                  setIsChainDropdownOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2 text-sm hover:bg-gray-50 transition-colors ${
                  chain.id === chainId ? 'bg-blue-50 text-blue-600' : 'text-gray-700'
                }`}
              >
                <div className={`w-3 h-3 rounded-full ${getChainColor(chain.id)}`}></div>
                <span className="font-medium">{chain.name}</span>
                {chain.id === chainId && (
                  <svg className="w-4 h-4 ml-auto text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 余额显示 */}
      <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
        <span className="text-sm font-medium">
          {balance ? `${parseFloat(balance.formatted).toFixed(4)} ${balance.symbol}` : '0.0000 ETH'}
        </span>
      </div>

      {/* 账户下拉菜单 */}
      <div className="relative" ref={accountDropdownRef}>
        <button
          onClick={() => setIsAccountDropdownOpen(!isAccountDropdownOpen)}
          className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        >
          {/* 头像 */}
          <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
            <span className="text-xs font-bold text-white">
              {address ? address.slice(2, 4).toUpperCase() : '??'}
            </span>
          </div>
          <span className="text-sm font-medium">
            {address ? formatAddress(address) : '未连接'}
          </span>
          <svg
            className={`w-4 h-4 transition-transform duration-200 ${isAccountDropdownOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* 账户操作下拉菜单 */}
        {isAccountDropdownOpen && (
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
            {/* 账户信息 */}
            <div className="px-4 py-3 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                  <span className="text-sm font-bold text-white">
                    {address ? address.slice(2, 4).toUpperCase() : '??'}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    {address ? formatAddress(address) : '未连接'}
                  </div>
                  <div className="text-xs text-gray-500">
                    {balance ? `${parseFloat(balance.formatted).toFixed(4)} ${balance.symbol}` : '0.0000 ETH'}
                  </div>
                </div>
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="py-1">
              <button
                onClick={() => {
                  copyAddress();
                  setIsAccountDropdownOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                复制地址
              </button>

              <a
                href={`${currentChain.blockExplorers?.default.url}/address/${address}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsAccountDropdownOpen(false)}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                在区块浏览器中查看
              </a>

              <div className="border-t border-gray-100 my-1"></div>

              <button
                onClick={() => {
                  disconnect();
                  setIsAccountDropdownOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                断开连接
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
