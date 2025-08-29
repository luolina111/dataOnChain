const { ethers } = require("hardhat");

async function main() {
  console.log("开始部署合约到 Sepolia...");

  // 获取部署账户
  const [deployer] = await ethers.getSigners();
  console.log("部署账户:", deployer.address);

  // 检查余额
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("账户余额:", ethers.formatEther(balance), "ETH");

  if (balance === 0n) {
    console.log("❌ 余额不足！请先获取 Sepolia ETH");
    return;
  }

  // 🔥 替换这里的合约名称为你的合约名
  const ContractName = await ethers.getContractFactory("DataLogger");
  
  console.log("正在部署合约...", ContractName);

  
  // 🔥 如果你的合约构造函数需要参数，在这里添加
  const contract = await ContractName.deploy();
  // 例如：const contract = await ContractName.deploy("param1", "param2");
  await contract.waitForDeployment();
  
  const contractAddress = await contract.getAddress();
  
  console.log("✅ 部署成功！");
  console.log("合约地址:", contractAddress);
  console.log("查看合约:", `https://sepolia.etherscan.io/address/${contractAddress}`);
  
  // 🔥 如果需要验证合约，取消下面的注释
  // console.log("等待几个区块后验证合约...");
  // await contract.deploymentTransaction().wait(6);
  // await hre.run("verify:verify", {
  //   address: contractAddress,
  //   constructorArguments: [], // 如果有构造函数参数，在这里添加
  // });
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("部署失败:", error);
    process.exit(1);
  });