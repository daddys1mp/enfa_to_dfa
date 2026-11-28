"""PERSON 3 - quick tests. Run: python backend/test_converter.py"""
import itertools
from automata import ENFA
from converter import subset_construction

SAMPLE = {
    "states": ["q0", "q1", "q2"], "alphabet": ["a", "b", "c"],
    "start": "q0", "finals": ["q2"],
    "transitions": [["q0", "a", "q0"], ["q0", "eps", "q1"], ["q1", "b", "q1"],
                    ["q1", "eps", "q2"], ["q2", "c", "q2"]],
}


def test_closure():
    n = ENFA.from_dict(SAMPLE)
    assert n.eps_closure({"q0"}) == frozenset({"q0", "q1", "q2"})
    assert n.eps_closure({"q2"}) == frozenset({"q2"})


def test_dfa_matches_nfa_on_all_short_strings():
    n = ENFA.from_dict(SAMPLE)
    d = subset_construction(n)
    for L in range(0, 6):
        for w in itertools.product("abc", repeat=L):
            w = "".join(w)
            assert n.accepts(w) == d.accepts(w), w


def test_dfa_is_complete_and_has_dead_state():
    d = subset_construction(ENFA.from_dict(SAMPLE))
    assert len(d.order) == 4
    assert frozenset() in d.order


def test_validation():
    bad = dict(SAMPLE, start="zzz")
    try:
        ENFA.from_dict(bad)
        assert False, "should have raised"
    except ValueError:
        pass


if __name__ == "__main__":
    test_closure(); test_dfa_matches_nfa_on_all_short_strings()
    test_dfa_is_complete_and_has_dead_state(); test_validation()
    print("All tests passed.")
