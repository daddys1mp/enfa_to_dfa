"""
PERSON 2 - Subset construction (e-NFA -> DFA)
---------------------------------------------
Owns: subset_construction(), DFA class, step log, DFA simulation, JSON output.
"""
from collections import deque


class DFA:
    def __init__(self, alphabet, start, finals, trans, order, steps):
        self.alphabet = alphabet
        self.start = start              # frozenset of NFA states
        self.finals = finals            # set of frozensets
        self.trans = trans              # (frozenset, symbol) -> frozenset
        self.order = order              # discovery order
        self.steps = steps
        self.names = {S: f"D{i}" for i, S in enumerate(order)}

    def accepts(self, word):
        cur = self.start
        for ch in word:
            if ch not in self.alphabet:
                return False
            cur = self.trans[(cur, ch)]
        return cur in self.finals

    def to_dict(self):
        n = self.names
        return {
            "alphabet": self.alphabet,
            "states": [{
                "name": n[S],
                "set": sorted(S),
                "start": S == self.start,
                "final": S in self.finals,
            } for S in self.order],
            "transitions": {
                n[S]: {a: n[self.trans[(S, a)]] for a in self.alphabet}
                for S in self.order
            },
            "steps": [{
                "from": n[st["from"]], "from_set": sorted(st["from"]),
                "symbol": st["symbol"],
                "move": sorted(st["move"]),
                "closure": sorted(st["closure"]),
                "to": n[st["to"]],
            } for st in self.steps],
        }


def subset_construction(enfa):
    start = enfa.eps_closure({enfa.start})
    order, seen, trans, steps = [start], {start}, {}, []
    queue = deque([start])

    while queue:
        S = queue.popleft()
        for a in enfa.alphabet:
            moved = enfa.move(S, a)
            T = enfa.eps_closure(moved)
            trans[(S, a)] = T
            steps.append({"from": S, "symbol": a, "move": moved, "closure": T, "to": T})
            if T not in seen:
                seen.add(T)
                order.append(T)
                queue.append(T)

    finals = {S for S in order if S & enfa.finals}
    return DFA(enfa.alphabet, start, finals, trans, order, steps)
