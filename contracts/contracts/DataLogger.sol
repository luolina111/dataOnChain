// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DataLogger {
  event DataStored(address indexed sender, string data);

  function storeData(string memory _data) public {
      emit DataStored(msg.sender, _data);
  }
}
