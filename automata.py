"""
PERSON 1 - Core automata model (epsilon-NFA)
--------------------------------------------
Owns: ENFA class, input validation, epsilon-closure, move(), direct NFA simulation.
"""
EPS = "eps"
EPS_ALIASES = {"eps", "epsilon", "ε", "λ", "lambda"}


class ENFA:
    def __init__(self, states, alphabet, start, finals, transitions):
        """transitions: dict  state -> symbol -> list of target states"""
        self.states = list(states)
        self.alphabet = list(alphabet)
        self.start = start
        self.finals = set(finals)
        self.delta = transitions
        self.validate()

    # ---------- construction from API payload ----------
    @classmethod
    def from_dict(cls, data):
        """data = {states, alphabet, start, finals, transitions: [[from, symbol, to], ...]}"""
        delta = {}
        for from_s, sym, to_s in data.get("transitions", []):
            sym = EPS if sym.strip().lower() in EPS_ALIASES else sym.strip()
            delta.setdefault(from_s, {}).setdefault(sym, []).append(to_s)
        return cls(data.get("states", []), data.get("alphabet", []),
                   data.get("start", ""), data.get("finals", []), delta)

    # ---------- validation ----------
    def validate(self):
        if not self.states:
            raise ValueError("Please enter at least one state.")
        if len(set(self.states)) != len(self.states):
            raise ValueError("Duplicate states found.")
        if not self.alphabet:
            raise ValueError("Please enter the input alphabet.")
        if EPS in self.alphabet:
            raise ValueError("'eps' is reserved for epsilon; remove it from the alphabet.")
        if self.start not in self.states:
            raise ValueError(f"Start state '{self.start}' is not in the state list.")
        for f in self.finals:
            if f not in self.states:
                raise ValueError(f"Final state '{f}' is not in the state list.")
        for s, moves in self.delta.items():
            if s not in self.states:
                raise ValueError(f"Transition from unknown state '{s}'.")
            for sym, targets in moves.items():
                if sym != EPS and sym not in self.alphabet:
                    raise ValueError(f"Symbol '{sym}' is not in the alphabet.")
                for t in targets:
                    if t not in self.states:
                        raise ValueError(f"Transition to unknown state '{t}'.")

    # ---------- core operations ----------
    def eps_closure(self, states):
        """All states reachable from `states` using only epsilon moves."""
        closure = set(states)
        stack = list(states)
        while stack:
            s = stack.pop()
            for t in self.delta.get(s, {}).get(EPS, []):
                if t not in closure:
                    closure.add(t)
                    stack.append(t)
        return frozenset(closure)

    def move(self, states, symbol):
        """States reachable from `states` on `symbol` (no epsilon closure)."""
        out = set()
        for s in states:
            out.update(self.delta.get(s, {}).get(symbol, []))
        return out

    def accepts(self, word):
        """Simulate the e-NFA directly (used to cross-check the DFA)."""
        cur = self.eps_closure({self.start})
        for ch in word:
            if ch not in self.alphabet:
                return False
            cur = self.eps_closure(self.move(cur, ch))
        return bool(cur & self.finals)
