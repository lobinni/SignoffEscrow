"""Official GenLayer Direct Mode smoke test; requires genlayer-test 0.30.0.

Run it with:  pip install genlayer-test==0.30.0 && python tests/direct_smoke.py

It deploys the submitted source into the official VM context and drives one
funded task through create, accept, deliver, assess and finalize. LLM answers
are mocked, so this proves GenVM compatibility of the contract methods — it
does not prove live validator consensus or an external payout.
"""
import json
from pathlib import Path

from gltest.direct import VMContext, deploy_contract

VERSION = "signoffdesk.v1.0.consensus-signoff"
DEADLINE = 1893542400  # one day after the warp point below


def warp(vm, iso):
    vm.warp(iso)
    import genlayer as gl

    gl.message.datetime = iso


vm = VMContext()
with vm.activate():
    contract = deploy_contract(
        Path(__file__).parents[1] / "contracts/signoff_escrow.py", vm
    )

    from genlayer import Address, u256
    import genlayer as gl

    assert contract.list_tasks(0, 10) == "[]"

    buyer = Address("0x" + "11" * 20)
    worker = Address("0x" + "22" * 20)

    warp(vm, "2030-01-01T00:00:00+00:00")
    vm.sender = buyer
    gl.message.value = u256(100)

    assert contract.get_version() == VERSION

    task_id = contract.create_task(
        str(worker),
        json.dumps(["State a measurable outcome", "State the owner of that outcome"]),
        DEADLINE,
        "direct-smoke",
        "100",
    )

    record = json.loads(contract.get_task(task_id))
    assert record["id"] == task_id
    assert record["state"] == "offered"
    assert record["baseline"]["worker"] == str(worker).lower()
    assert record["baseline"]["buyer"] == str(buyer).lower()
    assert record["baseline"]["deposit_wei"] == "100"

    baseline = record["baseline_hash"]
    with vm.prank(worker):
        contract.accept_task(task_id, baseline)
        contract.submit_delivery(
            task_id, "Outcome: shipped. Owner: operations."
        )
    assert json.loads(contract.get_task(task_id))["state"] == "submitted"

    # gltest 0.30 auto-decodes mocked JSON once, so mock the encoded payload.
    vm.mock_llm(".*", json.dumps(json.dumps({"criteria": ["met", "met"]})))
    contract.assess(task_id)
    assert vm.run_validator() is True
    assert (
        vm.run_validator(
            leader_result='{"criteria":[],"decision":"pass","context_hash":"forged"}'
        )
        is False
    )

    assessed = json.loads(contract.get_task(task_id))
    assert assessed["state"] == "reviewed"
    assert assessed["assessment"]["decision"] == "pass"

    warp(vm, "2030-01-01T02:00:00+00:00")
    contract.finalize(task_id)
    settled = json.loads(contract.get_task(task_id))
    assert settled["state"] == "settled"
    assert settled["settlement"]["recipient"] == str(worker).lower()
    assert settled["settlement"]["reason"] == "consensus_pass"
    assert settled["settlement"]["time"] >= settled["challenge_deadline"]
    assert contract.credit_of(str(worker)) == "100"

print("Direct Mode create/accept/deliver/assess/finalize passed")
