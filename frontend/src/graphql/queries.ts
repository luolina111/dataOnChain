import { gql } from '@apollo/client';

export const GET_LOG_RECORDS = gql`
  query GetLogRecords(
    $first: Int!
    $skip: Int!
    $orderBy: String!
    $orderDirection: String!
  ) {
    dataStoreds(
      first: $first
      skip: $skip
      orderBy: $orderBy
      orderDirection: $orderDirection
    ) {
      id
      sender
      data
      blockNumber
      blockTimestamp
      transactionHash
      parsedTimestamp
      parsedMessage
      parsedUploader
      parsedAction
    }
  }
`;

export const SEARCH_LOG_RECORDS = gql`
  query SearchLogRecords(
    $search: String!
    $first: Int!
    $skip: Int!
  ) {
    dataStoreds(
      where: {
        or: [
          { sender_contains: $search }
          { data_contains: $search }
          { parsedMessage_contains: $search }
        ]
      }
      first: $first
      skip: $skip
      orderBy: blockTimestamp
      orderDirection: desc
    ) {
      id
      sender
      data
      blockNumber
      blockTimestamp
      transactionHash
      parsedTimestamp
      parsedMessage
      parsedUploader
      parsedAction
    }
  }
`;

export const GET_LATEST_RECORDS = gql`
  query GetLatestRecords($first: Int!) {
    dataStoreds(
      first: $first
      orderBy: blockTimestamp
      orderDirection: desc
    ) {
      id
      sender
      parsedTimestamp
      parsedMessage
      blockTimestamp
      transactionHash
    }
  }
`;