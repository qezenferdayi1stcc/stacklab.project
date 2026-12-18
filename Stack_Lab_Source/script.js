// AI-assisted reference implementation for the interactive learning page.
const byId = id => document.getElementById(id);
const pairs = {")": "(", "]": "[", "}": "{"};

// Create a snapshot for every character so Previous can restore the old stack.
function buildTrace(expression) {
  const chars = Array.from(expression);
  const stack = [];
  const frames = [{ index: -1, stack: [], action: "READY", title: "Start with an empty stack", detail: "Select Next to read the first character.", status: "" }];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    let action, title, detail, status = "";
    if ("([{".includes(ch)) {
      stack.push(ch);
      action = "PUSH";
      title = "Push " + ch + " onto the stack";
      detail = "An opening bracket is stored until its matching closing bracket appears.";
    } else if (Object.prototype.hasOwnProperty.call(pairs, ch)) {
      if (stack.length === 0 || stack[stack.length - 1] !== pairs[ch]) {
        action = "MISMATCH";
        title = "Invalid: cannot match " + ch;
        detail = stack.length === 0 ? "There is no opening bracket on the stack." : "Expected " + pairs[ch] + " at the top, but found " + stack[stack.length - 1] + ".";
        frames.push({ index: i, stack: [...stack], action, title, detail, status: "bad" });
        return frames;
      }
      const opening = stack.pop();
      action = "POP";
      title = "Match " + opening + " with " + ch;
      detail = "The top opening bracket matches, so remove it from the stack.";
    } else {
      action = "SKIP";
      title = "Ignore " + (ch.trim() ? ch : "whitespace");
      detail = "This character is not a bracket. The stack does not change.";
    }
    if (i === chars.length - 1) {
      if (!stack.length) {
        title += " — balanced!";
        detail += " All characters are read and the stack is empty.";
        status = "good";
      } else {
        title += " — incomplete";
        detail += " The input ended, but opening brackets remain on the stack.";
        status = "bad";
      }
    }
    frames.push({ index: i, stack: [...stack], action, title, detail, status });
  }
  if (chars.length === 0) {
    frames[0] = { index: -1, stack: [], action: "VALID", title: "Balanced: empty expression", detail: "There are no unmatched brackets.", status: "good" };
  }
  return frames;
}

let expression = "{[()]}";
let frames = buildTrace(expression);
let step = 0;

function renderStack(target, values) {
  target.replaceChildren();
  if (!values.length) {
    const empty = document.createElement("div");
    empty.className = "empty-stack";
    empty.textContent = "Empty stack";
    target.append(empty);
    return;
  }
  // The last array item is drawn first, at the physical top.
  [...values].reverse().forEach((value, i) => {
    const element = document.createElement("div");
    element.className = "stack-item" + (i === 0 ? " top-item" : "");
    element.textContent = value;
    target.append(element);
  });
  target.scrollTop = 0;
}

function renderTrace() {
  const frame = frames[step];
  const chars = Array.from(expression);
  const charPanel = byId("characters");
  charPanel.replaceChildren();
  chars.forEach((ch, i) => {
    const cell = document.createElement("span");
    cell.className = "char" + (i < frame.index ? " done" : i === frame.index ? " active" : "");
    if (i === frame.index && frame.action === "MISMATCH") cell.classList.add("error");
    cell.textContent = ch.trim() ? ch : "␣";
    charPanel.append(cell);
  });
  if (!chars.length) charPanel.textContent = "Empty expression";
  byId("step-count").textContent = "Step " + (frame.index + 1) + " of " + chars.length;
  byId("action-label").textContent = frame.action;
  byId("step-title").textContent = frame.title;
  byId("step-detail").textContent = frame.detail;
  byId("message-box").className = "message-box" + (frame.status ? " " + frame.status : "");
  const percent = chars.length ? 100 * (frame.index + 1) / chars.length : 100;
  byId("progress").style.width = percent + "%";
  byId("progress").parentElement.setAttribute("aria-valuenow", Math.round(percent));
  renderStack(byId("live-stack"), frame.stack);
  byId("stack-size").textContent = frame.stack.length + (frame.stack.length === 1 ? " item" : " items");
  byId("stack-hint").textContent = frame.stack.length ? "Top: " + frame.stack[frame.stack.length - 1] + " — the next closing bracket must match this." : "The stack is empty.";
  byId("previous").disabled = step === 0;
  byId("next").disabled = step === frames.length - 1;
  byId("finish").disabled = step === frames.length - 1;
  const history = byId("history");
  history.replaceChildren();
  if (step === 0) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "No characters processed yet.";
    history.append(p);
  }
  for (let i = 1; i <= step; i++) {
    const row = document.createElement("div");
    row.className = "history-row";
    const number = document.createElement("span");
    number.className = "history-num";
    number.textContent = i;
    const action = document.createElement("span");
    action.className = "history-action";
    action.textContent = frames[i].action;
    const detail = document.createElement("span");
    detail.textContent = frames[i].title;
    row.append(number, action, detail);
    history.append(row);
  }
}

function loadExpression(value) {
  expression = value;
  byId("expression").value = value;
  frames = buildTrace(value);
  step = 0;
  renderTrace();
}

byId("start").addEventListener("click", () => loadExpression(byId("expression").value));
byId("expression").addEventListener("input", event => {
  expression = event.target.value;
  frames = buildTrace(expression);
  step = 0;
  renderTrace();
});
byId("expression").addEventListener("keydown", event => {
  if (event.key === "Enter") loadExpression(byId("expression").value);
});
document.querySelectorAll("[data-example]").forEach(button => {
  button.addEventListener("click", () => loadExpression(button.dataset.example));
});
byId("next").addEventListener("click", () => { if (step < frames.length - 1) step++; renderTrace(); });
byId("previous").addEventListener("click", () => { if (step > 0) step--; renderTrace(); });
byId("restart").addEventListener("click", () => { step = 0; renderTrace(); });
byId("finish").addEventListener("click", () => {
  // Check the current input immediately, even if the user has not clicked Load.
  if (byId("expression").value !== expression) loadExpression(byId("expression").value);
  step = frames.length - 1;
  renderTrace();
});

// Explore push, pop and peek independently.
let manual = ["10", "20"];
function manualRender(message) {
  renderStack(byId("manual-stack"), manual);
  byId("stack-message").textContent = message;
}
function pushValue() {
  const value = byId("stack-value").value.trim();
  if (!value) return manualRender("Enter a value first.");
  if (manual.length >= 20) return manualRender("This demo is limited to 20 items.");
  manual.push(value);
  manualRender("Pushed " + value + ". It is now the top item.");
  byId("stack-value").value = "";
}
byId("push").addEventListener("click", pushValue);
byId("stack-value").addEventListener("keydown", e => { if (e.key === "Enter") pushValue(); });
byId("pop").addEventListener("click", () => {
  manualRender(manual.length ? "Popped " + manual.pop() + " from the stack." : "The stack is empty. Nothing to pop.");
});
byId("peek").addEventListener("click", () => {
  manualRender(manual.length ? "Top item: " + manual[manual.length - 1] + ". Nothing was removed." : "The stack is empty. Nothing to peek at.");
});
byId("reset-stack").addEventListener("click", () => {
  manual = ["10", "20"];
  manualRender("Start with 10 and 20. The top is 20.");
});

// A miniature undo history: the last shape added is the first removed.
let actions = [];
function drawActions(message) {
  const canvas = byId("undo-shapes");
  canvas.replaceChildren();
  for (const action of actions) {
    const shape = document.createElement("span");
    shape.className = "shape";
    shape.setAttribute("aria-label", "Shape " + action);
    canvas.append(shape);
  }
  if (!actions.length) canvas.textContent = "Empty canvas";
  byId("undo-message").textContent = message;
}
byId("add-action").addEventListener("click", () => {
  if (actions.length >= 15) return drawActions("Canvas full. Undo an action first.");
  actions.push(actions.length + 1);
  drawActions("Added shape " + actions.length + " to the history stack.");
});
byId("undo-action").addEventListener("click", () => {
  drawActions(actions.length ? "Undid shape " + actions.pop() + ", the newest action." : "No action to undo.");
});

// Quiz answer indices are zero-based.
const questions = [
  { q: "What does LIFO mean?", options: ["Last In, First Out", "Last In, Final Order", "First In, First Out"], answer: 0, why: "The newest item is removed first." },
  { q: "Push A, then B, then C. What does pop return?", options: ["A", "C", "B"], answer: 1, why: "C was pushed last, so it is at the top." },
  { q: "What does peek do?", options: ["Deletes the top item", "Adds a new item", "Reads the top without deleting it"], answer: 2, why: "Peek does not change the stack." },
  { q: "Is ([)] a balanced expression?", options: ["Yes", "No"], answer: 1, why: "The closing parenthesis cannot match the square bracket at the top." },
  { q: "What is the worst-case time to check n characters?", options: ["O(1)", "O(n)", "O(n²)"], answer: 1, why: "Each character is processed once, and stack operations are amortized constant time." }
];
let answers = questions.map(() => null);
function renderQuiz() {
  byId("score").textContent = answers.filter((a, i) => a === questions[i].answer).length + " of " + questions.length + " correct";
  const list = byId("quiz-list");
  list.replaceChildren();
  questions.forEach((question, i) => {
    const card = document.createElement("article");
    card.className = "quiz-item";
    const title = document.createElement("h3");
    title.textContent = (i + 1) + ". " + question.q;
    card.append(title);
    question.options.forEach((option, j) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      if (answers[i] === j) button.classList.add(j === question.answer ? "correct" : "incorrect");
      button.setAttribute("aria-pressed", answers[i] === j);
      button.textContent = option;
      button.addEventListener("click", () => {
        answers[i] = j;
        renderQuiz();
        byId("quiz-list").children[i].querySelectorAll("button")[j].focus();
      });
      card.append(button);
    });
    const feedback = document.createElement("p");
    feedback.className = "quiz-feedback";
    feedback.setAttribute("aria-live", "polite");
    if (answers[i] !== null) {
      const correct = answers[i] === question.answer;
      feedback.classList.add(correct ? "good" : "bad");
      feedback.textContent = (correct ? "Correct! " : "Not quite. ") + question.why;
    }
    card.append(feedback);
    list.append(card);
  });
}
byId("reset-quiz").addEventListener("click", () => { answers = questions.map(() => null); renderQuiz(); });

// Python is embedded so the code is visible even if index.html opens from disk.
const pythonSource = "# AI-assisted reference implementation. Review and adapt for your own submission.\n\nclass Stack:\n    def __init__(self):\n        self.items = []  # Start with an empty list.\n\n    def push(self, item):\n        self.items.append(item)  # Add an item at the top.\n\n    def pop(self):\n        if self.is_empty():\n            raise IndexError(\"Stack is empty\")\n        return self.items.pop()  # Remove and return the top item.\n\n    def peek(self):\n        if self.is_empty():\n            raise IndexError(\"Stack is empty\")\n        return self.items[-1]  # Read the top without removing it.\n\n    def is_empty(self):\n        return len(self.items) == 0\n\n\ndef brackets_match(expression):\n    stack = Stack()\n    pairs = {\")\": \"(\", \"]\": \"[\", \"}\": \"{\"}\n\n    for char in expression:\n        if char in \"([{\":\n            stack.push(char)  # Remember an opening bracket.\n        elif char in pairs:\n            if stack.is_empty() or stack.peek() != pairs[char]:\n                return False  # No matching opening bracket.\n            stack.pop()  # A correct pair is complete.\n\n    return stack.is_empty()  # No opening brackets may remain.\n\n\nif __name__ == \"__main__\":\n    stack = Stack()\n    stack.push(10)\n    stack.push(20)\n    print(\"Peek:\", stack.peek())\n    print(\"Pop:\", stack.pop())\n    print(\"Remaining:\", stack.items)\n\n    for expression in [\"{[()]}\", \"([)]\", \"((a+b)\"]:\n        print(expression, \"->\", brackets_match(expression))\n";
byId("python-code").textContent = pythonSource;
byId("copy-code").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(pythonSource);
    byId("copy-code").textContent = "Copied!";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(byId("python-code"));
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    byId("copy-code").textContent = "Selected — press Ctrl/Cmd+C";
  }
});
renderTrace();
manualRender("Start with 10 and 20. The top is 20.");
drawActions("No actions yet.");
renderQuiz();
