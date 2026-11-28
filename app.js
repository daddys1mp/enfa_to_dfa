/*
  PERSON 5 - Frontend logic (talks to the Flask API)
  Owns: reading the form, fetch() calls, rendering tables/steps/test results,
        plus README / report / presentation.
*/
const $ = id => document.getElementById(id);

const EXAMPLE = {
  states: "q0, q1, q2",
  alphabet: "a, b, c",
  start: "q0",
  finals: "q2",
  transitions: "q0 a q0\nq0 eps q1\nq1 b q1\nq1 eps q2\nq2 c q2",
};

let lastNfa = null;

// ---------- helpers ----------
const splitList = s => s.split(/[\s,]+/).filter(Boolean);
const setLabel = arr => (arr.length ? "{" + arr.join(", ") + "}" : "∅");

function readForm() {
  const transitions = $("transitions").value.split("\n")
    .map(l => l.trim()).filter(Boolean)
    .map(line => {
      const t = line.split(/[\s,]+/).filter(Boolean);
      if (t.length < 3) throw new Error(`Bad transition line: "${line}" (use: from symbol to)`);
      return t.slice(2).map(target => [t[0], t[1], target]);  // allows "q0 a q1,q2"
    }).flat();

  return {
    states: splitList($("states").value),
    alphabet: splitList($("alphabet").value),
    start: $("start").value.trim(),
    finals: splitList($("finals").value),
    transitions,
  };
}

async function post(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "Server error");
  return data;
}

function showError(msg) {
  const box = $("error");
  box.textContent = msg;
  box.hidden = !msg;
}

// ---------- renderers ----------
function renderClosures(closures) {
  $("closures").innerHTML = Object.entries(closures)
    .map(([s, c]) => `<span class="chip">ECLOSE(${esc(s)}) = ${esc(setLabel(c))}</span>`).join("");
}

function renderTable(dfa) {
  const byName = Object.fromEntries(dfa.states.map(s => [s.name, s]));
  let html = "<tr><th>DFA state</th><th>NFA states</th>" +
    dfa.alphabet.map(a => `<th>${esc(a)}</th>`).join("") + "</tr>";
  dfa.states.forEach(s => {
    const mark = (s.start ? "→" : "") + (s.final ? "*" : "");
    html += `<tr class="${s.final ? "final" : ""}"><td>${mark} ${esc(s.name)}</td><td>${esc(setLabel(s.set))}</td>`;
    dfa.alphabet.forEach(a => {
      const t = byName[dfa.transitions[s.name][a]];
      html += `<td>${esc(t.name)} ${esc(setLabel(t.set))}</td>`;
    });
    html += "</tr>";
  });
  $("dfa-table").innerHTML = html;
}

function renderSteps(dfa) {
  let html = "<tr><th>From</th><th>Symbol</th><th>move(S, a)</th><th>ε-closure</th><th>To</th></tr>";
  dfa.steps.forEach(st => {
    html += `<tr><td>${esc(st.from)} ${esc(setLabel(st.from_set))}</td><td>${esc(st.symbol)}</td>` +
      `<td>${esc(setLabel(st.move))}</td><td>${esc(setLabel(st.closure))}</td><td>${esc(st.to)}</td></tr>`;
  });
  $("steps-table").innerHTML = html;
}

function renderTests(results) {
  const mark = ok => `<span class="${ok ? "ok" : "bad"}">${ok ? "ACCEPT" : "REJECT"}</span>`;
  let html = "<tr><th>String</th><th>ε-NFA</th><th>DFA</th><th>Match?</th></tr>";
  results.forEach(r => {
    html += `<tr><td>${r.word === "" ? "ε (empty)" : esc(r.word)}</td><td>${mark(r.nfa)}</td>` +
      `<td>${mark(r.dfa)}</td><td>${r.nfa === r.dfa ? "✔" : "✘"}</td></tr>`;
  });
  $("test-table").innerHTML = html;
}

// ---------- events ----------
$("btn-convert").addEventListener("click", async () => {
  try {
    showError("");
    lastNfa = readForm();
    const data = await post("/api/convert", lastNfa);
    $("output").hidden = false;
    renderClosures(data.closures);
    renderTable(data.dfa);
    drawGraph(data.dfa, $("graph"));
    renderSteps(data.dfa);
    $("test-table").innerHTML = "";
    $("output").scrollIntoView({ behavior: "smooth" });
  } catch (e) {
    $("output").hidden = true;
    showError(e.message);
  }
});

$("btn-test").addEventListener("click", async () => {
  try {
    showError("");
    if (!lastNfa) throw new Error("Convert an NFA first.");
    const words = $("words").value.split(",").map(w => w.trim());
    const data = await post("/api/test", { nfa: lastNfa, words });
    renderTests(data.results);
  } catch (e) {
    showError(e.message);
  }
});

$("btn-example").addEventListener("click", () => {
  Object.keys(EXAMPLE).forEach(k => ($(k).value = EXAMPLE[k]));
  $("words").value = "abc, aabbcc, ca, , b";
  showError("");
});

$("btn-clear").addEventListener("click", () => {
  Object.keys(EXAMPLE).forEach(k => ($(k).value = ""));
  $("output").hidden = true;
  showError("");
});
