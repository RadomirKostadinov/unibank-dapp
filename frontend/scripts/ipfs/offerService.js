import { ethers } from "https://cdn.jsdelivr.net/npm/ethers@6.13.5/+esm";
import { uploadOffer, getOffer } from "./ipfsService.js";

export async function createOffer(contract, buyer, price, name) {
    const epoch = await contract.ownershipEpoch();
    const priceInWei = ethers.parseEther(price);

    const cid = await uploadOffer({
        name,
        buyer,
        price: priceInWei.toString(),
        epoch: epoch.toString()
    });

    const transaction = await contract.createOffer(buyer, priceInWei, epoch, cid);
    await transaction.wait();

    return cid;
}

export async function deleteOffer(contract, buyer){
    const transaction = await contract.deleteOffer(buyer);
    await transaction.wait();
}

export async function replaceOfferPrice(contract, buyer, price, name) {
    const epoch = await contract.ownershipEpoch();
    const priceInWei = ethers.parseEther(price);

    const cid = await uploadOffer({
        name,
        buyer,
        price: priceInWei.toString(),
        epoch: epoch.toString()
    });

    const transaction = await contract.replaceOfferPrice(buyer, priceInWei, epoch, cid);
    await transaction.wait();

    return cid;
}

export async function acceptOffer(contract, amount) {
    const offer = await contract.saleOffers(contract.runner.address);
    const data = await getOffer(offer.cid);

    const payment = ethers.parseEther(amount);

    const transaction = await contract.acceptOffer(data.price, data.epoch, { value: payment });
    await transaction.wait();
}