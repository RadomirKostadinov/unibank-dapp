import { ethers } from "https://cdn.jsdelivr.net/npm/ethers@6.13.5/+esm";

import { getOffer } from "../ipfs/ipfsService.js";
import * as offerService from "../ipfs/offerService.js";

export function showView(id) {
    const views = document.querySelector(".offers-card").children;

    for (const view of views) {
        view.classList.toggle("d-none", view.id !== id);
    }

    document.querySelector(".component-offers").classList.remove("d-none");
}

function showEmptyOffers(viewId) {
    const message = document.getElementById("offersMessage");

    document.getElementById(viewId).append(message);
    message.classList.remove("d-none");
}

function showMessage(text) {
    const message = document.getElementById("message");

    document.getElementById("messageText").textContent = text;
    message.classList.add("show");

    setTimeout(() => {
        message.classList.remove("show");
    }, 4000);
}

function shortAddress(address) {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function initActions(contract) {
    const card = document.querySelector(".offers-card");

    card.onclick = (event) => {
        const button = event.target.closest("button");
        if (!button) return;

        const buyer = button.dataset.buyer;

        switch (button.id || button.dataset.action) {
            case "createOfferBtn": return showView("createOffer");
            case "acceptOfferBtn": return showView("acceptOffer");
            case "edit": return loadEditOffer(contract, buyer);

            case "delete":
                document.getElementById("deleteBuyer").textContent = shortAddress(buyer);
                document.getElementById("confirmDelete").dataset.buyer = buyer;
                return showView("deleteOffer");

            case "confirmCreate": return createOffer(contract);
            case "confirmReplace": return replaceOffer(contract, buyer);
            case "confirmDelete": return deleteOffer(contract, buyer);
            case "confirmAccept": return acceptOffer(contract);

            case "backToOffers":
            case "cancelReplace":
            case "cancelDelete":
                return showView("sentOffers");

            case "cancelAccept": return showView("receivedOffer");
        }
    };
}

export async function loadOffers(contract, account) {
    const owner = await contract.owner();
    const isOwner = owner.toLowerCase() === account.toLowerCase();

    showView(isOwner ? "sentOffers" : "receivedOffer");

    initActions(contract);

    if (isOwner) return loadSentOffers(contract);

    return loadReceivedOffer(contract, account, owner);
}

async function loadSentOffers(contract) {
    const list = document.getElementById("offersList");
    const buyers = new Set(await contract.getBuyers());

    document.getElementById("offersMessage").classList.add("d-none");
    list.replaceChildren();

    for (const buyer of buyers) {
        const { cid } = await contract.saleOffers(buyer);

        if (!cid) continue;

        let name;

        try {
            const offer = await getOffer(cid);
            name = offer.name;
        } catch (error) {
            console.warn(error.message);
        }

        renderOffer(buyer, name);
    }

    if (!list.children.length) showEmptyOffers("sentOffers");
}

async function loadReceivedOffer(contract, account, owner) {
    const details = document.getElementById("receivedOfferDetails");

    details.classList.add("d-none");
    document.getElementById("offersMessage").classList.add("d-none");

    try {
        const { cid, epoch } = await contract.saleOffers(account);

        if (!cid || epoch !== await contract.ownershipEpoch()) {
            return showEmptyOffers("receivedOffer");
        }

        const offer = await getOffer(cid);

        if (BigInt(offer.epoch) !== epoch) return showEmptyOffers("receivedOffer");

        const seller = shortAddress(owner);
        const price = ethers.formatEther(offer.price);

        document.querySelectorAll(".offer-seller").forEach(el => el.textContent = seller);
        document.querySelectorAll(".offer-price").forEach(el => el.textContent = `${price} ETH`);

        document.getElementById("confirmAccept").dataset.price = price;
        details.classList.remove("d-none");

    } catch (error) {
        showMessage(error.shortMessage || error.message);
    }
}

function renderOffer(buyer, name) {
    const template = document.getElementById("offerTemplate");
    const row = template.content.cloneNode(true);
    
    row.querySelector(".offer-avatar").textContent =
        name?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "?";
    row.querySelector(".offer-name").textContent = name || "Unknown";
    row.querySelector(".offer-address").textContent = shortAddress(buyer);

    const editButton = row.querySelector(".edit-btn");
    const deleteButton = row.querySelector(".delete-btn");

    editButton.dataset.action = "edit";
    editButton.dataset.buyer = buyer;

    deleteButton.dataset.action = "delete";
    deleteButton.dataset.buyer = buyer;

    document.getElementById("offersList").append(row);
}

async function createOffer(contract) {
    const name = document.getElementById("buyerName").value.trim();
    const buyer = document.getElementById("buyerAddress").value.trim();
    const price = document.getElementById("offerPrice").value.trim();

    if (!ethers.isAddress(buyer)) return showMessage("Invalid address.");
    if (!name) return showMessage("Invalid name.");

    try {
        if (ethers.parseEther(price) <= 0n) {
            return showMessage("Invalid price.");
        }

        showView("pending");

        await offerService.createOffer(contract, buyer, price, name);

    } catch (error) {
        showView("createOffer");
        return showMessage(error.shortMessage || error.message);
    }

    showView("sentOffers");
    await loadSentOffers(contract);
}

async function deleteOffer(contract, buyer) {
    try {
        showView("pending");

        await offerService.deleteOffer(contract, buyer);

    } catch (error) {
        showView("deleteOffer");
        return showMessage(error.shortMessage || error.message);
    }

    showView("sentOffers");
    await loadSentOffers(contract);
}

async function loadEditOffer(contract, buyer) {
    try {
        const { cid } = await contract.saleOffers(buyer);
        const offer = await getOffer(cid);

        document.getElementById("editBuyerName").value = offer.name || "";
        document.getElementById("editBuyerAddress").value = buyer;
        document.getElementById("editOfferPrice").value = ethers.formatEther(offer.price);
        document.getElementById("confirmReplace").dataset.buyer = buyer;

        showView("replaceOffer");

    } catch (error) {
        showMessage(error.shortMessage || error.message);
    }
}

async function replaceOffer(contract, buyer) {
    const name = document.getElementById("editBuyerName").value.trim();
    const price = document.getElementById("editOfferPrice").value.trim();

    if (!name) return showMessage("Invalid name.");

    try {
        if (ethers.parseEther(price) <= 0n) {
            return showMessage("Invalid price.");
        }

        showView("pending");

        await offerService.replaceOfferPrice(contract, buyer, price, name);

    } catch (error) {
        showView("replaceOffer");
        return showMessage(error.shortMessage || error.message);
    }

    showView("sentOffers");
    await loadSentOffers(contract);
}

async function acceptOffer(contract) {
    const amount = document.getElementById("confirmAccept").dataset.price;

    try {
        showView("pending");
        await offerService.acceptOffer(contract, amount);

    } catch (error) {
        showView("acceptOffer");
        return showMessage(error.shortMessage || error.message);
    }

    window.location.reload();
}