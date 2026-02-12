import { useState, useEffect, useMemo, useRef } from "react";
import "./App.css";

const unitsByCategory = {
  length: {
    meter: 1,
    kilometer: 0.001,
    centimeter: 100,
    mile: 0.000621371,
  },
  weight: {
    gram: 1,
    kilogram: 0.001,
    pound: 0.00220462,
  },
  temperature: ["C", "F", "K"],
};

const convertTemperature = (v, from, to) => {
  if (from === to) return v;
  if (from === "C" && to === "F") return (v * 9) / 5 + 32;
  if (from === "F" && to === "C") return ((v - 32) * 5) / 9;
  if (from === "C" && to === "K") return v + 273.15;
  if (from === "K" && to === "C") return v - 273.15;
  if (from === "F" && to === "K") return ((v - 32) * 5) / 9 + 273.15;
  if (from === "K" && to === "F") return ((v - 273.15) * 9) / 5 + 32;
};

function App() {
  const [category, setCategory] = useState("length");
  const [value, setValue] = useState(1);
  const [from, setFrom] = useState("meter");
  const [to, setTo] = useState("kilometer");

  const [history, setHistory] = useState(
    () => JSON.parse(localStorage.getItem("history")) || [],
  );

  const [rates, setRates] = useState({});
  const [loading, setLoading] = useState(true);

  /* 🌍 Currency API */
  useEffect(() => {
    fetch("https://api.frankfurter.dev/v1/latest?base=USD")
      .then((r) => r.json())
      .then((d) => {
        setRates({ USD: 1, ...d.rates });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  /* 🔢 Units per category */
  const unitOptions = useMemo(() => {
    if (category === "currency") return Object.keys(rates).sort();
    if (category === "temperature") return unitsByCategory.temperature;
    return Object.keys(unitsByCategory[category]);
  }, [category, rates]);

  /* 🧮 Result calculation */
  const result = useMemo(() => {
    if (!value) return "";

    let res;
    const v = Number(value);

    if (category === "temperature") {
      res = convertTemperature(v, from, to);
    } else if (category === "currency") {
      if (!rates[from] || !rates[to]) return "";
      res = (v / rates[from]) * rates[to];
    } else {
      const base = v / unitsByCategory[category][from];
      res = base * unitsByCategory[category][to];
    }

    return Number(res)
      .toFixed(10)
      .replace(/\.?0+$/, "");
  }, [value, from, to, category, rates]);

  /* 🕒 History tracking */
  const prev = useRef(null);
  const entryRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    const entry = `${value} ${from} → ${result} ${to}`;
    entryRef.current = entry;
  }, [value, from, to, result]);

  useEffect(() => {
    if (result && prev.current !== result) {
      setHistory((h) => [entryRef.current, ...h.slice(0, 4)]);
      prev.current = result;
    }
  }, [result]);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const changeCategory = (c) => {
    setCategory(c);
    const opts =
      c === "currency"
        ? Object.keys(rates).sort()
        : c === "temperature"
          ? unitsByCategory.temperature
          : Object.keys(unitsByCategory[c]);

    setFrom(opts[0]);
    setTo(opts[1]);
  };

  if (loading && category === "currency") {
    return <p>Loading exchange rates…</p>;
  }

  return (
    <div className="converter">
      <h1>Unit Converter</h1>

      <select onChange={(e) => changeCategory(e.target.value)}>
        <option value="length">Length</option>
        <option value="weight">Weight</option>
        <option value="temperature">Temperature</option>
        <option value="currency">Currency (Live)</option>
      </select>

      <input
        type="number"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />

      <div className="row">
        <select value={from} onChange={(e) => setFrom(e.target.value)}>
          {unitOptions.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>

        <button onClick={swap}>⇄</button>

        <select value={to} onChange={(e) => setTo(e.target.value)}>
          {unitOptions.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
      </div>

      <div className="result">
        {result} {to}
      </div>

      <h2>History</h2>
      <ul className="history">
        {history.map((h, i) => (
          <li key={i} className="history-item">
            <span>{h}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
