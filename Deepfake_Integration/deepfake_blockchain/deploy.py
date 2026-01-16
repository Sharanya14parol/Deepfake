from web3 import Web3
import json
from solcx import compile_source, set_solc_version

# ✅ Use Solidity 0.8.20 (compatible with Ganache)
set_solc_version('0.8.20')

# ✅ Connect to Ganache
GANACHE_URL = "http://127.0.0.1:8545"
w3 = Web3(Web3.HTTPProvider(GANACHE_URL))

# ✅ Your Ganache account details
ACCOUNT = "0xFD585bb6f8760ad121920853cE1F498F21E351EE"
PRIVATE_KEY = "0xe40fa7cd4613b68d0beabc4699a3d3e713be132653d277fae14988ef251389cb"

def deploy_fixed_contract():
    # ✅ Updated Solidity contract with getAllFileHashes() and getEvidenceCount()
    contract_source = '''
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract DeepfakeEvidenceRegistry {

    struct Evidence {
        string fileHash;
        string modelVersion;
        string prediction;
        uint256 confidence;
        uint256 timestamp;
        string transactionHash;
    }

    mapping(string => Evidence) private evidences;
    string[] private fileHashes;

    event EvidenceStored(
        string fileHash,
        string modelVersion,
        string prediction,
        uint256 confidence,
        uint256 timestamp,
        string transactionHash
    );

    function registerEvidence(
        string memory fileHash,
        string memory modelVersion,
        string memory prediction,
        uint256 confidence
    ) public {
        require(bytes(evidences[fileHash].fileHash).length == 0, "Evidence already exists");

        uint256 currentTime = block.timestamp;
        string memory txHash = _toHex(blockhash(block.number - 1));

        evidences[fileHash] = Evidence(
            fileHash,
            modelVersion,
            prediction,
            confidence,
            currentTime,
            txHash
        );

        fileHashes.push(fileHash);

        emit EvidenceStored(fileHash, modelVersion, prediction, confidence, currentTime, txHash);
    }

    function getEvidence(string memory fileHash)
        public
        view
        returns (
            string memory,
            string memory,
            string memory,
            uint256,
            uint256,
            string memory
        )
    {
        Evidence memory e = evidences[fileHash];
        require(bytes(e.fileHash).length > 0, "No evidence found");
        return (e.fileHash, e.modelVersion, e.prediction, e.confidence, e.timestamp, e.transactionHash);
    }

    function getAllFileHashes() public view returns (string[] memory) {
        return fileHashes;
    }

    function getEvidenceCount() public view returns (uint256) {
        return fileHashes.length;
    }

    function evidenceExists(string memory fileHash) public view returns (bool) {
        return bytes(evidences[fileHash].fileHash).length > 0;
    }

    function _toHex(bytes32 data) internal pure returns (string memory) {
        bytes memory alphabet = "0123456789abcdef";
        bytes memory str = new bytes(64);
        for (uint i = 0; i < 32; i++) {
            str[i*2] = alphabet[uint8(data[i] >> 4)];
            str[i*2+1] = alphabet[uint8(data[i] & 0x0f)];
        }
        return string(str);
    }
}
'''

    print("📦 Compiling Solidity contract...")
    compiled_sol = compile_source(contract_source)
    contract_interface = compiled_sol['<stdin>:DeepfakeEvidenceRegistry']

    # ✅ Create contract instance
    contract_tx = w3.eth.contract(
        abi=contract_interface['abi'],
        bytecode=contract_interface['bin']
    )

    nonce = w3.eth.get_transaction_count(ACCOUNT)

    transaction = contract_tx.constructor().build_transaction({
        'from': ACCOUNT,
        'nonce': nonce,
        'gas': 3000000,
        'gasPrice': w3.to_wei('20', 'gwei')
    })

    print("🚀 Deploying contract to Ganache...")
    signed_tx = w3.eth.account.sign_transaction(transaction, PRIVATE_KEY)
    tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash)

    print(f"✅ Contract deployed successfully!")
    print(f"📍 Contract Address: {receipt.contractAddress}")

    # ✅ Save ABI file (used by frontend)
    abi_path = r"C:\Users\SHARANYA\Downloads\Deepfake_Integration\Deepfake_Integration\deepfake_blockchain\contract_abi.json"
    with open(abi_path, 'w') as f:
        json.dump(contract_interface['abi'], f, indent=2)
    print(f"💾 ABI saved to: {abi_path}")

    return receipt.contractAddress


if __name__ == "__main__":
    new_address = deploy_fixed_contract()
    print(f"\n🎉 Deployment complete! ✅ Update CONTRACT_ADDRESS in frontend to: {new_address}")
