# 1. 初始化 Subgraph 项目
mkdir subgraph
cd subgraph

# 2. 初始化 subgraph (在 The Graph Studio)
graph init --studio your-subgraph-name

# 3. 替换生成的文件为上面提供的配置文件

# 4. 更新 subgraph.yaml 中的合约地址
# 将 "YOUR_CONTRACT_ADDRESS" 替换为实际的合约地址

# 5. 生成类型和构建
graph codegen && graph build

# 6. 认证 (从 The Graph Studio 获取认证密钥)
graph auth --studio YOUR_DEPLOY_KEY_HERE

# 7. 部署到 Studio
graph deploy --studio your-subgraph-name

# 8. 等待同步完成后，获取查询端点
# 示例: https://api.studio.thegraph.com/query/your-subgraph-name/version/v0.0.1