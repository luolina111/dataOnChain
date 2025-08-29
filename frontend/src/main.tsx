// src/main.tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
// import { ApolloProvider } from '@apollo/client'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { apolloClient } from './graphql/apolloClient'
import { config } from './wagmi' // 你的 wagmi 配置
import App from './App'
import './index.css'

const queryClient = new QueryClient()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {/* <ApolloProvider client={apolloClient}> */}
          <App />
        {/* </ApolloProvider> */}
      </QueryClientProvider>
    </WagmiProvider>
  </React.StrictMode>,
)