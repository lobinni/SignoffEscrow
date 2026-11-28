"""Executes the submitted Python contract with mocked GenLayer host services.

Not a substitute for GenVM Direct Mode or a funded live integration run.
"""
import sys
import types
import json
import copy
import unittest
import importlib.util
import datetime
from pathlib import Path
from unittest.mock import patch


class Address(str):
    def __new__(cls, value):
        aliases = {
            "buyer": "0x" + "11" * 20,
            "worker": "0x" + "22" * 20,
            "stranger": "0x" + "33" * 20,
        }
        return super().__new__(cls, aliases.get(value, value))


class Generic:
    def __class_getitem__(cls, item):
        return dict


class Arr:
    def __class_getitem__(cls, item):
        return list


class Decorator:
    def __call__(self, fn):
        return fn

    payable = property(lambda self: self)


class Return:
    def __init__(self, data):
        self.calldata = data


class Message(types.SimpleNamespace):
    @property
    def datetime(self):
        return datetime.datetime.fromtimestamp(
            gl.block.timestamp, datetime.timezone.utc
        ).isoformat()


gl = types.SimpleNamespace(
    Contract=object,
    public=types.SimpleNamespace(view=Decorator(), write=Decorator()),
    message=Message(sender_address=Address("buyer"), value=0),
    block=types.SimpleNamespace(timestamp=1000),
)
gl.evm = types.SimpleNamespace(contract_interface=lambda cls: cls)
gl.contract = types.SimpleNamespace(Contract=object)
gl.nondet = types.SimpleNamespace(
    exec_prompt=lambda prompt: json.dumps({"criteria": ["met", "met"]})
)
gl.vm = types.SimpleNamespace(Return=Return)


def run_nondet(leader, validator):
    result = leader()
    if not validator(Return(result)):
        raise Exception("consensus_disagreement")
    return result


gl.vm.run_nondet = run_nondet

module = types.ModuleType("genlayer")
module.__dict__.update(gl.__dict__)
storage = types.ModuleType("genlayer.storage")
storage.TreeMap = Generic
storage.DynArray = Arr
sys.modules["genlayer.storage"] = storage
for key, value in dict(
    gl=gl,
    Address=Address,
    u256=int,
    u64=int,
    u32=int,
    TreeMap=Generic,
    DynArray=Arr,
).items():
    setattr(module, key, value)
sys.modules["genlayer"] = module

spec = importlib.util.spec_from_file_location(
    "signoff", Path(__file__).parents[1] / "contracts/signoff_escrow.py"
)
contract = importlib.util.module_from_spec(spec)
spec.loader.exec_module(contract)


class TransferRecorder:
    def __init__(self, recipient):
        self.recipient = recipient

    def emit_transfer(self, *, value):
        CONTRACT.transfers.append((self.recipient, value))


CONTRACT = contract
CONTRACT.transfers = []


class SignoffEscrowTests(unittest.TestCase):
    def setUp(self):
        CONTRACT.transfers = []
        self.c = contract.SignoffEscrow()
        self.c.tasks = {}
        self.c.ids = []
        self.c.credits = {}
        gl.block.timestamp = 1000
        gl.message.sender_address = Address("buyer")
        gl.message.value = 100
        gl.nondet.exec_prompt = lambda prompt: json.dumps({"criteria": ["met", "met"]})
        self.id = self.c.create_task(
            Address("worker"),
            json.dumps(["State an outcome", "State an owner"]),
            2000,
            "nonce",
            "100",
        )

    def record(self):
        return json.loads(self.c.get_task(self.id))

    def delivery(self):
        gl.message.sender_address = Address("worker")
        self.c.accept_task(self.id, self.record()["baseline_hash"])
        self.c.submit_delivery(self.id, "Outcome: shipped early. Owner: operations.")

    def test_version_marker(self):
        self.assertEqual(self.c.get_version(), "signoffdesk.v1.0.consensus-signoff")

    def test_deposit_units_and_canonical_wei(self):
        gl.message.value = 10**34
        with self.assertRaisesRegex(Exception, "test_deposit"):
            self.c.create_task(
                Address("worker"), '["A"]', 2000, "other", "10000000000000000"
            )
        gl.message.value = 100
        with self.assertRaisesRegex(Exception, "deposit_unit_mismatch"):
            self.c.create_task(Address("worker"), '["A"]', 2000, "other", "1")

    def test_worker_must_be_hex_wallet(self):
        with self.assertRaisesRegex(Exception, "wallet_must_be_hex_string"):
            self.c.create_task(1234, '["A"]', 2000, "bad", "100")

    def test_criteria_bounds_and_uniqueness(self):
        with self.assertRaisesRegex(Exception, "one_to_eight_criteria"):
            self.c.create_task(Address("worker"), "[]", 2000, "c1", "100")
        with self.assertRaisesRegex(Exception, "duplicate_criteria"):
            self.c.create_task(
                Address("worker"), json.dumps(["same", "same"]), 2000, "c2", "100"
            )

    def test_nonce_reuse_rejected(self):
        with self.assertRaisesRegex(Exception, "nonce_reused"):
            self.c.create_task(
                Address("worker"),
                json.dumps(["State an outcome", "State an owner"]),
                2000,
                "nonce",
                "100",
            )

    def test_only_named_worker_accepts_and_confirms_terms(self):
        gl.message.sender_address = Address("stranger")
        with self.assertRaisesRegex(Exception, "only_worker"):
            self.c.accept_task(self.id, self.record()["baseline_hash"])
        gl.message.sender_address = Address("worker")
        with self.assertRaisesRegex(Exception, "terms_not_confirmed"):
            self.c.accept_task(self.id, "forged")
        gl.message.sender_address = Address("buyer")
        with self.assertRaisesRegex(Exception, "only_worker"):
            self.c.accept_task(self.id, self.record()["baseline_hash"])

    def test_delivery_is_immutable(self):
        self.delivery()
        with self.assertRaisesRegex(Exception, "delivery_closed"):
            self.c.submit_delivery(self.id, "changed")
        with self.assertRaisesRegex(Exception, "delivery_closed"):
            gl.block.timestamp = 2000
            gl.message.sender_address = Address("worker")
            self.c.submit_delivery(self.id, "late")

    def test_challenge_window_blocks_early_settlement(self):
        self.delivery()
        self.c.assess(self.id)
        self.assertEqual(self.record()["state"], "reviewed")
        with self.assertRaisesRegex(Exception, "not_finalizable"):
            self.c.finalize(self.id)
        gl.block.timestamp = 4600
        self.c.finalize(self.id)
        self.assertEqual(self.c.credit_of(Address("worker")), "100")
        with self.assertRaisesRegex(Exception, "not_finalizable"):
            self.c.finalize(self.id)

    def test_timeout_refunds_from_every_live_state(self):
        gl.block.timestamp = 2000
        self.c.finalize(self.id)
        self.assertEqual(self.c.credit_of(Address("buyer")), "100")
        self.assertEqual(self.record()["settlement"]["reason"], "delivery_timeout")

    def test_dispute_timeout_refunds_buyer(self):
        self.delivery()
        self.c.assess(self.id)
        gl.message.sender_address = Address("stranger")
        with self.assertRaisesRegex(Exception, "parties_only"):
            self.c.challenge(self.id, "not mine")
        gl.message.sender_address = Address("buyer")
        self.c.challenge(self.id, "Missing owner line")
        gl.block.timestamp = 87400
        self.c.finalize(self.id)
        self.assertEqual(self.record()["settlement"]["reason"], "dispute_timeout")
        self.assertEqual(self.c.credit_of(Address("buyer")), "100")

    def test_inconclusive_and_failed_reviews_refund(self):
        self.delivery()
        gl.nondet.exec_prompt = lambda prompt: json.dumps(
            {"criteria": ["met", "unknown"]}
        )
        self.c.assess(self.id)
        gl.block.timestamp = 4600
        self.c.finalize(self.id)
        self.assertEqual(self.c.credit_of(Address("buyer")), "100")

        second = contract.SignoffEscrow()
        second.tasks = {}
        second.ids = []
        second.credits = {}
        gl.block.timestamp = 1000
        gl.message.sender_address = Address("buyer")
        gl.message.value = 100
        gl.nondet.exec_prompt = lambda prompt: json.dumps(
            {"criteria": ["unmet", "met"]}
        )
        other = second.create_task(
            Address("worker"), json.dumps(["A", "B"]), 2000, "n2", "100"
        )
        gl.message.sender_address = Address("worker")
        second.accept_task(other, json.loads(second.get_task(other))["baseline_hash"])
        second.submit_delivery(other, "text")
        second.assess(other)
        gl.block.timestamp = 4600
        second.finalize(other)
        self.assertEqual(second.credit_of(Address("buyer")), "100")

    def test_malformed_model_leaves_state_unchanged(self):
        self.delivery()
        gl.nondet.exec_prompt = lambda prompt: '{"criteria":["met"]}'
        with self.assertRaisesRegex(Exception, "malformed_verdict"):
            self.c.assess(self.id)
        self.assertEqual(self.record()["state"], "submitted")
        gl.block.timestamp = 87400
        self.c.finalize(self.id)
        self.assertEqual(self.record()["settlement"]["reason"], "assessment_timeout")

    def test_validator_disagreement_rejected(self):
        self.delivery()
        answers = iter(
            ['{"criteria":["met","met"]}', '{"criteria":["unmet","met"]}']
        )
        gl.nondet.exec_prompt = lambda prompt: next(answers)
        with self.assertRaisesRegex(Exception, "consensus_disagreement"):
            self.c.assess(self.id)
        self.assertEqual(self.record()["state"], "submitted")

    def test_resolution_reevaluates_with_objection(self):
        self.delivery()
        self.c.assess(self.id)
        self.c.challenge(self.id, "Missing owner line")
        gl.nondet.exec_prompt = lambda prompt: json.dumps(
            {"criteria": ["unmet", "met"]}
        )
        self.c.resolve(self.id)
        gl.block.timestamp = 87400
        self.c.finalize(self.id)
        self.assertEqual(len(self.record()["assessments"]), 2)
        self.assertEqual(self.c.credit_of(Address("buyer")), "100")

    def test_sponsored_release_is_bound_to_credit_owner(self):
        self.delivery()
        self.c.assess(self.id)
        gl.block.timestamp = 4600
        self.c.finalize(self.id)
        gl.message.sender_address = Address("stranger")
        with self.assertRaisesRegex(Exception, "nothing_to_withdraw"):
            self.c.withdraw_for(Address("stranger"))
        self.assertEqual(self.c.credit_of(Address("worker")), "100")
        with patch.object(contract, "Recipient", TransferRecorder):
            self.assertEqual(self.c.withdraw_for(Address("worker")), "100")
        self.assertEqual(CONTRACT.transfers, [(Address("worker"), 100)])
        self.assertEqual(self.c.credit_of(Address("worker")), "0")
        with self.assertRaisesRegex(Exception, "nothing_to_withdraw"):
            self.c.withdraw_for(Address("worker"))
        with self.assertRaisesRegex(Exception, "wallet_must_be_hex_string"):
            self.c.withdraw_for("forged")

    def test_plain_withdraw_stays_sender_bound(self):
        self.c.credits[Address("worker")] = 100
        gl.message.sender_address = Address("stranger")
        with self.assertRaisesRegex(Exception, "nothing_to_withdraw"):
            self.c.withdraw()
        gl.message.sender_address = Address("worker")
        with patch.object(contract, "Recipient", TransferRecorder):
            self.c.withdraw()
        self.assertEqual(CONTRACT.transfers, [(Address("worker"), 100)])
        self.assertEqual(self.c.credits[Address("worker")], 0)

    def test_listing_is_paged_and_bounded(self):
        ids = json.loads(self.c.list_tasks(0, 50))
        self.assertEqual(ids, [self.id])
        with self.assertRaisesRegex(Exception, "invalid_page"):
            self.c.list_tasks(0, 51)
        self.assertEqual(json.loads(self.c.list_tasks(5, 10)), [])

    def test_record_hash_covers_latest_state(self):
        self.delivery()
        first = self.record()["record_hash"]
        self.c.assess(self.id)
        second = self.record()["record_hash"]
        self.assertNotEqual(first, second)
        self.assertEqual(self.record()["record_hash"], copy.deepcopy(second))


if __name__ == "__main__":
    unittest.main()
