import { getContract } from "../contract/contract.js";
import { loadBalance } from "./balance.js";
import { loadDetails } from "../details/details.js";
import { loadOffers } from "../offers/offers.js";
import { ethereum, connectWallet } from "./metamaskService.js";

const connectButton = document.getElementById("connect");
const message = document.getElementById("message");
const profile = document.getElementById("profile");
const address = document.getElementById("address");

export let contract;

async function showProfile(account) {
    contract = await getContract(account, ethereum);

    address.textContent = `${account.slice(0, 6)}...${account.slice(-4)}`;
    connectButton.classList.replace("d-flex", "d-none");
    profile.classList.replace("d-none", "d-flex");

    document.getElementById("walletDisconnected").classList.add("d-none");
    document.getElementById("walletConnected").classList.remove("d-none");

    await loadBalance(contract, account);
    await loadDetails(contract);
    await loadOffers(contract, account);

    const events = ["OfferCreated", "OfferDeleted", "OfferPriceReplaced", "OfferAccepted"];

    for (const event of events) {
        await contract.on(event, () => {
            if (document.querySelector("#sentOffers:not(.d-none), #receivedOffer:not(.d-none)")) {
                loadOffers(contract, account).catch(console.error);
            }
        });
    }

    await contract.runner.provider.on("block", () => {
        loadBalance(contract, account).catch(console.error);
        loadDetails(contract).catch(console.error);
    });
}

// ОБНОВЯВАНЕ В РЕАЛНО ВРЕМЕ

// async function showProfile(account) {
//     contract?.runner.provider.removeAllListeners();                       // без дублирани слушатели
//     contract = await getContract(account, ethereum);

//     address.textContent = `${account.slice(0, 6)}...${account.slice(-4)}`;
//     connectButton.classList.replace("d-flex", "d-none");
//     profile.classList.replace("d-none", "d-flex");

//     document.getElementById("walletDisconnected").classList.add("d-none");
//     document.getElementById("walletConnected").classList.remove("d-none");

//     const refresh = async () => {
//         await loadBalance(contract, account);
//         await loadDetails(contract);
//         await loadOffers(contract, account);
//     };

//     await refresh();

//     contract.runner.provider.pollingInterval = 10000;     // по-рядко питане към RPC-то
//     contract.runner.provider.on("block", refresh);     //обновява и баланса, но е възможно да има твърде много заявки(трябва да се тества).
//     contract.on("*", refresh);    // Това е решение за горния ред ако има проблем със заявките.
// }

try {
    const accounts = await ethereum.request({
        method: "eth_accounts"
    });

    if (accounts.length) {
        await showProfile(accounts[0]);
    }
} catch (error) {
    console.warn(error.message);
}

connectButton.addEventListener("click", async () => {
    try {
        connectButton.disabled = true;

        const account = await connectWallet();

        await showProfile(account);

    } catch (error) {
        document.getElementById("messageText").textContent =
            error.shortMessage || error.message;

        message.classList.add("show");

        setTimeout(() => {
            message.classList.remove("show");
        }, 4000);

    } finally {
        connectButton.disabled = false;
    }
});