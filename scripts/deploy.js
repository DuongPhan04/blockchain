const hre = require("hardhat");

async function main() {
  console.log("Deploying GradeContract...");

  // Get the contract factory
  const GradeContract = await hre.ethers.getContractFactory("GradeContract");

  // Deploy the contract
  const gradeContract = await GradeContract.deploy();

  // Wait for deployment
  await gradeContract.waitForDeployment();

  const address = await gradeContract.getAddress();

  console.log("✅ GradeContract deployed to:", address);
  console.log("\n📝 Copy this address to frontend/.env:");
  console.log(`REACT_APP_CONTRACT_ADDRESS=${address}`);

  // Get owner
  const owner = await gradeContract.owner();
  console.log("\n👤 Contract Owner:", owner);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
