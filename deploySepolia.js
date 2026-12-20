import { network, artifacts } from "hardhat";
import { ethers } from "ethers";

const connection = await network.create();
const provider = new ethers.BrowserProvider(connection.provider);

const signer = await provider.getSigner();
const artifact = await artifacts.readArtifact("UniBank");

const chain = await provider.getNetwork();

if (chain.chainId !== 11155111n) {throw new Error("Wrong network");}

const factory = new ethers.ContractFactory(
    artifact.abi,
    artifact.bytecode,
    signer
);

console.log("Deploying UniBank...");

const contract = await factory.deploy();
await contract.waitForDeployment();

console.log("Contract address:", await contract.getAddress());
console.log("Owner:", await contract.owner());

const receipt = await contract.deploymentTransaction().wait();

console.log("Deployment block:", receipt.blockNumber);
console.log("Transaction hash:", receipt.hash);