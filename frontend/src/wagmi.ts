import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import {
  arbitrum,
  base,
  mainnet,
  optimism,
  polygon,
  sepolia,
} from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'Data OnChain DApp',
  projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID, // 从 https://cloud.walletconnect.com 获取
  chains: [mainnet, sepolia],
});