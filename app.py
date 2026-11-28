"""
PERSON 3 - Flask server / REST API + tests
------------------------------------------
Owns: routes, error handling, serving the frontend, test_converter.py
Run:  python backend/app.py   ->  http://127.0.0.1:5000
"""
import os
from flask import Flask, request, jsonify, send_from_directory
from automata import ENFA
from converter import subset_construction

FRONTEND = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))
app = Flask(__name__, static_folder=FRONTEND, static_url_path="")


@app.route("/")
def index():
    return send_from_directory(FRONTEND, "index.html")


@app.post("/api/convert")
def convert():
    """Body: {states, alphabet, start, finals, transitions:[[from,sym,to],...]}"""
    try:
        enfa = ENFA.from_dict(request.get_json(force=True))
        dfa = subset_construction(enfa)
        closures = {s: sorted(enfa.eps_closure({s})) for s in enfa.states}
        return jsonify(ok=True, dfa=dfa.to_dict(), closures=closures)
    except (ValueError, KeyError, TypeError) as e:
        return jsonify(ok=False, error=str(e)), 400


@app.post("/api/test")
def test_strings():
    """Body: {nfa: {...same as above...}, words: ["abc", ""]}"""
    try:
        body = request.get_json(force=True)
        enfa = ENFA.from_dict(body["nfa"])
        dfa = subset_construction(enfa)
        results = [{"word": w, "nfa": enfa.accepts(w), "dfa": dfa.accepts(w)}
                   for w in body.get("words", [])]
        return jsonify(ok=True, results=results)
    except (ValueError, KeyError, TypeError) as e:
        return jsonify(ok=False, error=str(e)), 400


if __name__ == "__main__":
    app.run(debug=True)
