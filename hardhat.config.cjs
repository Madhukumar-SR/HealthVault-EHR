const key=process.env.SEPOLIA_PRIVATE_KEY;
const url=process.env.SEPOLIA_RPC_URL;
module.exports={solidity:{version:"0.8.26",settings:{evmVersion:"shanghai",optimizer:{enabled:true,runs:200}}},paths:{sources:"./contracts",artifacts:"./hardhat-artifacts",cache:"./hardhat-cache"},networks:{...(key&&url?{sepolia:{url,accounts:[key],chainId:11155111}}:{})}};
