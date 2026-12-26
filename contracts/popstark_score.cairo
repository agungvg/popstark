// PopStark score registry — DRAFT, not deployed yet.
// Milestone 1 of the seed plan: deploy on Starknet Sepolia, then mainnet in M3.
// Design: a score card is anchored against the block that seeded the round.
// Anti-replay: one submission per (player, block_number). The contract stores
// the card digest only; the full replay data (schedule derivation) is public
// and deterministic from the block hash, so verification stays off-chain cheap.

use starknet::ContractAddress;

#[starknet::interface]
pub trait IPopStarkScore<TContractState> {
    fn submit_score(
        ref self: TContractState,
        block_number: u64,
        score: u32,
        pops: u32,
        best_combo: u32,
        card_digest: felt252,
    );
    fn get_card(self: @TContractState, player: ContractAddress, block_number: u64) -> (u32, felt252);
    fn best_score(self: @TContractState, player: ContractAddress) -> u32;
    fn total_cards(self: @TContractState) -> u64;
}

#[starknet::contract]
pub mod PopStarkScore {
    use starknet::{ContractAddress, get_caller_address};
    use super::IPopStarkScore;

    #[storage]
    struct Storage {
        cards: starknet::storage::Map<(ContractAddress, u64), (u32, felt252)>,
        best: starknet::storage::Map<ContractAddress, u32>,
        total: u64,
    }

    #[event]
    #[derive(Drop, starknet::Event)]
    pub enum Event {
        ScoreAnchored: ScoreAnchored,
    }

    #[derive(Drop, starknet::Event)]
    pub struct ScoreAnchored {
        #[key]
        pub player: ContractAddress,
        #[key]
        pub block_number: u64,
        pub score: u32,
        pub card_digest: felt252,
    }

    #[abi(embed_v0)]
    impl PopStarkScoreImpl of IPopStarkScore<ContractState> {
        fn submit_score(
            ref self: ContractState,
            block_number: u64,
            score: u32,
            pops: u32,
            best_combo: u32,
            card_digest: felt252,
        ) {
            assert!(score <= 100_000, "score out of range");
            assert!(pops <= 500, "pops out of range");
            assert!(best_combo <= pops, "combo exceeds pops");
            let player = get_caller_address();
            let (existing, _) = self.cards.read((player, block_number));
            assert!(existing == 0, "card already anchored for this block");
            self.cards.write((player, block_number), (score, card_digest));
            if score > self.best.read(player) {
                self.best.write(player, score);
            }
            self.total.write(self.total.read() + 1);
            self.emit(ScoreAnchored { player, block_number, score, card_digest });
        }

        fn get_card(self: @ContractState, player: ContractAddress, block_number: u64) -> (u32, felt252) {
            self.cards.read((player, block_number))
        }

        fn best_score(self: @ContractState, player: ContractAddress) -> u32 {
            self.best.read(player)
        }

        fn total_cards(self: @ContractState) -> u64 {
            self.total.read()
        }
    }
}
