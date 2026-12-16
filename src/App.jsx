import { useState, useEffect } from "react";
import "./styles.css";

const CATEGORIES = [
  { id: 18, name: "Computers" },
  { id: 9, name: "General Knowledge" },
  { id: 17, name: "Science & Nature" },
  { id: 15, name: "Video Games" },
];
const DIFFICULTIES = ["easy", "medium", "hard"];
const TIME_LIMIT = 15;
const TIMEOUT = "__timeout__";

function shuffle(list) {
  return [...list].sort(() => Math.random() - 0.5);
}

function formatQuestions(results) {
  return results.map((item) => {
    const correct = decodeURIComponent(item.correct_answer);
    const wrong = item.incorrect_answers.map(decodeURIComponent);
    return {
      question: decodeURIComponent(item.question),
      options: shuffle([correct, ...wrong]),
      answer: correct,
    };
  });
}

export default function App() {
  const [screen, setScreen] = useState("start");
  const [category, setCategory] = useState(18);
  const [difficulty, setDifficulty] = useState("easy");
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
  const [best, setBest] = useState(() => {
    try {
      return Number(localStorage.getItem("quiz-best")) || 0;
    } catch {
      return 0;
    }
  });

  const current = questions[index];

  async function startQuiz() {
    setScreen("loading");
    try {
      const url = `https://opentdb.com/api.php?amount=10&category=${category}&difficulty=${difficulty}&type=multiple&encode=url3986`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Request failed");
      const data = await res.json();
      if (data.response_code !== 0) throw new Error("No questions");
      setQuestions(formatQuestions(data.results));
      setIndex(0);
      setScore(0);
      setSelected(null);
      setTimeLeft(TIME_LIMIT);
      setScreen("quiz");
    } catch {
      setScreen("error");
    }
  }

  useEffect(() => {
    if (screen !== "quiz" || selected !== null) return;
    if (timeLeft === 0) {
      setSelected(TIMEOUT);
      return;
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [screen, selected, timeLeft]);

  function choose(option) {
    if (selected !== null) return;
    setSelected(option);
    if (option === current.answer) setScore((s) => s + 1);
  }

  function next() {
    if (index + 1 === questions.length) {
      if (score > best) {
        setBest(score);
        try {
          localStorage.setItem("quiz-best", String(score));
        } catch {
          // storage may be unavailable
        }
      }
      setScreen("result");
      return;
    }
    setIndex(index + 1);
    setSelected(null);
    setTimeLeft(TIME_LIMIT);
  }

  if (screen === "start") {
    return (
      <main>
        <h1>React Quiz</h1>
        <p className="best">Best score: {best}</p>
        <div className="row">
          <select value={category} onChange={(e) => setCategory(Number(e.target.value))}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            {DIFFICULTIES.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>
        <button className="primary" onClick={startQuiz}>Start</button>
      </main>
    );
  }

  if (screen === "loading") {
    return <main><h1>Loading questions...</h1></main>;
  }

  if (screen === "error") {
    return (
      <main>
        <h1>Could not load questions</h1>
        <p className="best">Wait a few seconds and try again.</p>
        <button className="primary" onClick={() => setScreen("start")}>Back</button>
      </main>
    );
  }

  if (screen === "result") {
    return (
      <main>
        <h1>Quiz complete</h1>
        <p className="score">{score} / {questions.length}</p>
        <p className="best">Best score: {best}</p>
        <button className="primary" onClick={() => setScreen("start")}>Play again</button>
      </main>
    );
  }

  return (
    <main>
      <p className="count">Question {index + 1} of {questions.length}</p>
      <div className="timer">
        <div style={{ width: `${(timeLeft / TIME_LIMIT) * 100}%` }} />
      </div>
      <h1>{current.question}</h1>
      <div className="options">
        {current.options.map((option) => {
          let status = "";
          if (selected !== null) {
            if (option === current.answer) status = "correct";
            else if (option === selected) status = "wrong";
          }
          return (
            <button key={option} className={status} onClick={() => choose(option)}>
              {option}
            </button>
          );
        })}
      </div>
      {selected === TIMEOUT && <p className="best">Time's up!</p>}
      {selected !== null && (
        <button className="primary" onClick={next}>
          {index + 1 === questions.length ? "See result" : "Next"}
        </button>
      )}
    </main>
  );
}