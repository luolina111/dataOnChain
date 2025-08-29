import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client';

// 替换为你的 Subgraph URL
const SUBGRAPH_URL = 'https://api.studio.thegraph.com/query/your-subgraph-name/your-version/v0.0.1';

const httpLink = createHttpLink({
  uri: SUBGRAPH_URL,
});

export const apolloClient = new ApolloClient({
  link: httpLink,
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          dataStoreds: {
            merge(existing, incoming, { args }) {
              // 处理分页数据合并
              if (args?.skip === 0) {
                return incoming;
              }
              return existing ? [...existing, ...incoming] : incoming;
            },
          },
        },
      },
    },
  }),
  defaultOptions: {
    watchQuery: {
      errorPolicy: 'all',
      fetchPolicy: 'cache-and-network',
    },
    query: {
      errorPolicy: 'all',
      fetchPolicy: 'cache-first',
    },
  },
});
